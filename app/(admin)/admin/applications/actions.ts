"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ReviewAssignmentStatus, type ReviewDecision, type ReviewRecommendation } from "@prisma/client";
import { writeAuditLog } from "@/lib/admin/audit";
import { plural, times } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { applicationFeeDue } from "@/lib/conference-access";
import { isReviewChoice, isReviewDecision, isReviewRecommendation } from "@/lib/review-flow";
import {
  proformaResendQueue,
  proformaSendStats,
  resendProformaInvoices,
  sendProformaInvoice,
} from "@/lib/conference-payment";
import { prisma } from "@/lib/db";

/** Back to the admin page the button was on, keeping its filters, with a notice. */
function backTo(
  returnTo: FormDataEntryValue | null,
  fallback: string,
  kind: "updated" | "error",
  message: string,
): never {
  const path =
    typeof returnTo === "string" && /^\/admin\/applications(\/[\w-]+)?(\?[^#]*)?$/.test(returnTo)
      ? returnTo
      : fallback;
  const url = new URL(path, "http://admin.invalid");
  for (const key of ["updated", "error", "deleted"]) url.searchParams.delete(key);
  url.searchParams.set(kind, message);
  redirect(`${url.pathname}${url.search}`);
}

/** Email one registration its proforma invoice again. Only for a fee that is due. */
export async function resendProformaAction(formData: FormData) {
  const actor = requireAdmin(await getCurrentUser());
  const id = String(formData.get("applicationId") ?? "");
  const returnTo = formData.get("returnTo");
  const detail = `/admin/applications/${id}`;

  const app = await prisma.conferenceApplication.findUnique({
    where: { id },
    select: { id: true, email: true, status: true, paymentStatus: true },
  });
  if (!app) backTo(returnTo, "/admin/applications", "error", "That registration no longer exists.");
  if (!applicationFeeDue(app)) {
    backTo(returnTo, detail, "error", `No fee is due from ${app.email}, so there is no proforma invoice to send.`);
  }

  const result = await sendProformaInvoice(app.id);
  await writeAuditLog({
    actorId: actor.id,
    action: "proforma.resend",
    entityType: "ConferenceApplication",
    entityId: app.id,
    after: { to: app.email, sent: result.ok, error: result.error },
  });
  revalidatePath("/admin/applications");
  revalidatePath(detail);

  if (!result.ok) {
    backTo(returnTo, detail, "error", `The proforma invoice to ${app.email} was not sent: ${result.error ?? "the mail server refused it"}.`);
  }
  const count = (await proformaSendStats([app.id])).get(app.id)?.count ?? 1;
  backTo(returnTo, detail, "updated", `Proforma invoice sent to ${app.email}. It has gone out ${times(count)} in total.`);
}

/**
 * Email the proforma invoice to everyone in the current edition whose fee is
 * due, skipping anyone sent one in the last hour.
 */
export async function resendAllProformasAction(formData: FormData) {
  const actor = requireAdmin(await getCurrentUser());
  const returnTo = formData.get("returnTo");
  const list = "/admin/applications";

  const edition = await prisma.edition.findFirst({ where: { isCurrent: true }, select: { id: true } });
  if (!edition) backTo(returnTo, list, "error", "There is no current edition.");

  const { due, queue } = await proformaResendQueue(edition.id);
  if (queue.length === 0) {
    backTo(
      returnTo,
      list,
      "updated",
      due === 0
        ? "Nobody has a fee due, so no proforma invoices were sent."
        : "Nothing sent: everyone with a fee due was emailed a proforma invoice in the last hour.",
    );
  }

  const result = await resendProformaInvoices(queue);
  await writeAuditLog({
    actorId: actor.id,
    action: "proforma.resend_all",
    entityType: "Edition",
    entityId: edition.id,
    after: { due, queued: queue.length, ...result },
  });
  revalidatePath(list);
  revalidatePath("/admin");

  const parts = [`Proforma invoice sent to ${plural(result.sent, "person", "people")}.`];
  if (result.failed > 0) {
    parts.push(`${plural(result.failed, "email")} could not be sent; press the button again to retry them.`);
  }
  if (result.remaining > 0) {
    parts.push(`${plural(result.remaining, "person", "people")} still to go; press the button again to continue.`);
  }
  backTo(returnTo, list, result.sent === 0 && result.failed > 0 ? "error" : "updated", parts.join(" "));
}

function choiceFields(choice: string): {
  recommendation: ReviewRecommendation | null;
  decision: ReviewDecision | null;
} {
  if (!isReviewChoice(choice)) return { recommendation: null, decision: null };
  return {
    recommendation: isReviewRecommendation(choice) ? choice : null,
    decision: isReviewDecision(choice) ? choice : null,
  };
}

/** Save the signed-in organiser's own programme review from the applications list. */
export async function saveAdminReviewAction(formData: FormData) {
  const actor = requireAdmin(await getCurrentUser());
  const applicationId = String(formData.get("applicationId") ?? "");
  const returnTo = formData.get("returnTo");
  const list = "/admin/applications";
  const choice = String(formData.get("choice") ?? "");
  const publicComments = String(formData.get("publicComments") ?? "").trim() || null;
  const confidentialComments = String(formData.get("confidentialComments") ?? "").trim() || null;

  if (!applicationId) backTo(returnTo, list, "error", "That registration no longer exists.");

  const application = await prisma.conferenceApplication.findUnique({
    where: { id: applicationId },
    select: { id: true, name: true, participationCategory: true },
  });
  if (!application) backTo(returnTo, list, "error", "That registration no longer exists.");
  if (application.participationCategory === "ATTENDEE") {
    backTo(returnTo, list, "error", `${application.name} is an attendee, so there is no abstract to review.`);
  }
  if (!isReviewChoice(choice)) {
    backTo(returnTo, list, "error", `Choose a recommendation before saving the review for ${application.name}.`);
  }
  if (isReviewRecommendation(choice) && !publicComments) {
    backTo(
      returnTo,
      list,
      "error",
      `Write comments for the authors before saving the review for ${application.name}. Not my expertise does not need them.`,
    );
  }

  const fields = choiceFields(choice);
  const existing = await prisma.applicationReview.findUnique({
    where: { applicationId_reviewerId: { applicationId, reviewerId: actor.id } },
    select: { id: true, status: true, decision: true, recommendation: true, startedAt: true },
  });
  const now = new Date();
  const review = await prisma.applicationReview.upsert({
    where: { applicationId_reviewerId: { applicationId, reviewerId: actor.id } },
    create: {
      applicationId,
      reviewerId: actor.id,
      assignedById: actor.id,
      ...fields,
      publicComments,
      confidentialComments,
      status: ReviewAssignmentStatus.COMPLETED,
      startedAt: now,
      submittedAt: now,
    },
    update: {
      assignedById: actor.id,
      ...fields,
      score: null,
      expertise: null,
      publicComments,
      confidentialComments,
      status: ReviewAssignmentStatus.COMPLETED,
      startedAt: existing?.startedAt ?? now,
      submittedAt: now,
    },
  });

  await writeAuditLog({
    actorId: actor.id,
    action: "review.submit",
    entityType: "ApplicationReview",
    entityId: review.id,
    before: existing
      ? { status: existing.status, decision: existing.decision, recommendation: existing.recommendation }
      : undefined,
    after: {
      applicationId,
      via: "admin-applications",
      status: review.status,
      decision: review.decision,
      recommendation: review.recommendation,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${applicationId}`);
  revalidatePath("/admin/reviews");
  revalidatePath("/admin/decisions");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/reviews");
  backTo(returnTo, list, "updated", `Admin review saved for ${application.name}.`);
}
