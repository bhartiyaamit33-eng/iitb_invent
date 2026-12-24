import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { saveAbstractFile } from "@/lib/abstract-storage";
import {
  conferenceFeePaiseFor,
  isPdfBuffer,
  isValidEmail,
  isValidPhone,
  MAX_ABSTRACT_BYTES,
  CFP_CLOSED_MESSAGE,
  CFP_SUBMISSIONS_OPEN,
  needsAbstract,
  needsPhdYear,
  parseParticipation,
  parsePhdYear,
  parsePostdoc,
  parseProfessional,
  participationLabel,
  payableAtRegistration,
  phdYearLabel,
  postdocLabel,
  professionalLabel,
} from "@/lib/conference";
import { newConferenceToken } from "@/lib/conference-server";
import { ensureApplicationNumbers } from "@/lib/application-number";
import { ensurePayerId, sendProformaInvoice } from "@/lib/conference-payment";
import {
  sendConferenceApplicationCopy,
} from "@/lib/email/transactions";
import {
  REGISTRATION_PAUSED_MESSAGE,
  isConferenceRegistrationPaused,
} from "@/lib/registration-pause";

export type ConferenceSubmitResult =
  /** feeDue: an attendee registration, payable now (proforma emailed). */
  | { ok: true; paymentToken: string; feeDue: boolean }
  | { error: string };

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function isUploadedFile(value: FormDataEntryValue | null): value is File {
  return (
    !!value &&
    typeof value === "object" &&
    "arrayBuffer" in value &&
    typeof (value as File).arrayBuffer === "function" &&
    typeof (value as File).size === "number" &&
    typeof (value as File).name === "string"
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Validate and persist a conference application.
 * Always resolves with a result — never redirects — so a reverse proxy
 * cannot leave the browser waiting on a Server Action forever.
 */
export async function processConferenceApplication(
  formData: FormData,
): Promise<ConferenceSubmitResult> {
  if (isConferenceRegistrationPaused()) {
    return { error: REGISTRATION_PAUSED_MESSAGE };
  }
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return { error: "Please log in to complete registration." };
  }
  const email = sessionUser.email.trim().toLowerCase();
  const name = str(formData, "name") || sessionUser.name.trim();
  const phone = str(formData, "phone");
  const institution = str(formData, "institution");
  const professional = parseProfessional(str(formData, "professionalCategory"));
  const professionalOther = str(formData, "professionalOther");
  const phdYear = needsPhdYear(professional ?? "OTHER")
    ? parsePhdYear(str(formData, "phdYear"))
    : null;
  const seekingPostdoc = parsePostdoc(str(formData, "seekingPostdoc"));
  const participation = parseParticipation(
    str(formData, "participationCategory"),
  );
  const participationOther = str(formData, "participationOther");
  const paperTitle = str(formData, "paperTitle");
  const file = formData.get("abstract");

  if (!name || name.length < 2) {
    return { error: "Please enter your name." };
  }
  if (!isValidEmail(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (!isValidPhone(phone)) {
    return { error: "Please enter a valid phone number." };
  }
  if (!institution) {
    return { error: "Please enter your institution name." };
  }
  if (!professional) {
    return { error: "Please choose your professional category." };
  }
  if (professional === "OTHER" && !professionalOther) {
    return { error: "Please describe your professional category." };
  }
  if (needsPhdYear(professional) && !phdYear) {
    return { error: "Please choose your current PhD year." };
  }
  if (!participation) {
    return { error: "Please choose a participation category." };
  }
  if (participation === "OTHER" && !participationOther) {
    return { error: "Please describe your participation category." };
  }
  if (!CFP_SUBMISSIONS_OPEN && participation !== "ATTENDEE") {
    return { error: CFP_CLOSED_MESSAGE };
  }

  const abstractRequired = needsAbstract(participation);
  const payNow = payableAtRegistration(participation);
  if (abstractRequired && !paperTitle) {
    return {
      error: "Please enter the proposed title of your paper or poster.",
    };
  }

  const edition = await prisma.edition.findFirst({
    where: { isCurrent: true },
  });
  if (!edition) {
    return { error: "The current edition is not configured yet." };
  }

  let abstractBytes: Buffer | null = null;
  let abstractFileName: string | null = null;
  if (isUploadedFile(file) && file.size > 0) {
    if (file.size > MAX_ABSTRACT_BYTES) {
      return { error: "The extended abstract must be a PDF under 10 MB." };
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isPdfBuffer(bytes)) {
      return { error: "Please upload a PDF file for the extended abstract." };
    }
    abstractBytes = bytes;
    abstractFileName =
      file.name.replace(/[/\\]/g, "").slice(0, 180) || "abstract.pdf";
  } else if (abstractRequired) {
    return {
      error: "Please upload an extended abstract as a PDF (max 10 MB).",
    };
  }

  const linkedUser = sessionUser;

  const feePaise = conferenceFeePaiseFor(professional);
  const existing = await prisma.conferenceApplication.findUnique({
    where: { editionId_email: { editionId: edition.id, email } },
    select: { id: true, paymentStatus: true, participationCategory: true },
  });
  if (
    !CFP_SUBMISSIONS_OPEN &&
    existing &&
    existing.participationCategory !== "ATTENDEE"
  ) {
    return {
      error:
        "You already have a paper or poster submission. The call for papers is closed, so that registration cannot be changed here.",
    };
  }
  const lockFee =
    existing?.paymentStatus === "PAID" || existing?.paymentStatus === "WAIVED";
  if (existing && !lockFee) {
    await prisma.applicationReview.deleteMany({
      where: { applicationId: existing.id },
    });
  }

  const application = await prisma.conferenceApplication.upsert({
    where: { editionId_email: { editionId: edition.id, email } },
    create: {
      editionId: edition.id,
      userId: linkedUser?.id ?? null,
      email,
      name,
      phone,
      institution,
      professionalCategory: professional,
      professionalOther: professional === "OTHER" ? professionalOther : null,
      phdYear,
      seekingPostdoc,
      participationCategory: participation,
      participationOther: participation === "OTHER" ? participationOther : null,
      paperTitle: payNow ? null : paperTitle || null,
      sendCopy: true,
      abstractViewToken: newConferenceToken(),
      paymentToken: newConferenceToken(),
      paymentAmountPaise: feePaise,
      ...(payNow ? { status: "ATTENDEE", paymentStatus: "UNPAID" } : {}),
    },
    update: {
      userId: linkedUser?.id ?? null,
      name,
      phone,
      institution,
      professionalCategory: professional,
      professionalOther: professional === "OTHER" ? professionalOther : null,
      phdYear,
      seekingPostdoc,
      participationCategory: participation,
      participationOther: participation === "OTHER" ? participationOther : null,
      paperTitle: payNow ? null : paperTitle || null,
      sendCopy: true,
      createdAt: new Date(),
      ...(lockFee
        ? {}
        : {
            paymentAmountPaise: feePaise,
            status: payNow ? "ATTENDEE" : "RECEIVED",
            paymentStatus: payNow ? "UNPAID" : "NOT_REQUIRED",
          }),
    },
  });

  if (abstractBytes && abstractFileName) {
    try {
      const stored = await withTimeout(
        saveAbstractFile({
          applicationId: application.id,
          bytes: abstractBytes,
          fileName: abstractFileName,
        }),
        20_000,
        "PDF upload timed out. Please try again.",
      );
      await prisma.conferenceApplication.update({
        where: { id: application.id },
        data: {
          abstractFileName,
          abstractStorage: stored.storage,
          abstractStorageKey: stored.key,
        },
      });
    } catch (err) {
      console.error("[conference] abstract upload", err);
      const message =
        err instanceof Error && err.message.includes("timed out")
          ? err.message
          : "Could not store the PDF. Please try again.";
      return { error: message };
    }
  }

  const saved = await prisma.conferenceApplication.findUniqueOrThrow({
    where: { id: application.id },
  });

  const eventName = "IITB INV.ENT";
  const payload = {
    name: saved.name,
    email: application.email,
    phone: application.phone,
    institution: application.institution,
    professional: professionalLabel(
      saved.professionalCategory,
      saved.professionalOther,
    ),
    phdYear: phdYearLabel(saved.phdYear),
    seekingPostdoc: postdocLabel(saved.seekingPostdoc),
    participation: participationLabel(
      saved.participationCategory,
      saved.participationOther,
    ),
    paperTitle: saved.paperTitle ?? "",
    abstractFileName: saved.abstractFileName ?? "",
    eventName,
    isPaperOrPoster: needsAbstract(saved.participationCategory),
    participationCategory: saved.participationCategory,
  };

  await ensureApplicationNumbers();
  const numbered = await prisma.conferenceApplication.findUniqueOrThrow({
    where: { id: saved.id },
    select: { applicationNumber: true },
  });

  const feeDue = payNow && !lockFee;
  if (feeDue) {
    // Mint the registration ID now so the email and the pay page agree on it.
    await ensurePayerId(saved);
    void sendProformaInvoice(saved.id);
  } else {
    void sendConferenceApplicationCopy({
      ...payload,
      applicationNumber: numbered.applicationNumber ?? "",
      to: saved.email,
      userId: saved.userId,
      applicationId: saved.id,
    }).catch(() => undefined);
  }

  // Organisers are not emailed per registration; new ones show on the admin overview.

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath("/dashboard");
  revalidatePath("/research");
  revalidatePath("/register");
  return { ok: true, paymentToken: saved.paymentToken, feeDue };
}
