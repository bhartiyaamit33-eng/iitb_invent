"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAuditLog } from "@/lib/admin/audit";
import { requireAdmin } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import {
  applicationStatusLabel,
  isOrganiserOutcome,
  organiserOutcomeStatus,
  participantDecisionMessage,
} from "@/lib/conference";
import { reviewConferenceApplication } from "@/lib/conference-review";
import { prisma } from "@/lib/db";
import { isPlagiarismStatus } from "@/lib/review-flow";

function back(view: string, kind: "updated" | "error", message: string): never {
  const params = new URLSearchParams();
  if (view && view !== "awaiting") params.set("view", view);
  params.set(kind, message.slice(0, 300));
  const query = params.toString();
  redirect(`/admin/decisions${query ? `?${query}` : ""}`);
}

/** Record Turnitin, the organiser's comment, and email the participant the final result. */
export async function decideApplicationAction(formData: FormData) {
  const actor = requireAdmin(await getCurrentUser());
  const view = String(formData.get("view") ?? "awaiting");
  const id = String(formData.get("applicationId") ?? "");
  const outcome = String(formData.get("outcome") ?? "");
  const comment = String(formData.get("adminComment") ?? "").trim();
  const plagiarismStatus = String(formData.get("plagiarismStatus") ?? "");
  const plagiarismNotes = String(formData.get("plagiarismNotes") ?? "").trim() || null;
  const sendEmail = formData.get("sendEmail") === "on";

  if (!id || !isOrganiserOutcome(outcome)) {
    back(view, "error", "Choose paper, poster, or not selected.");
  }
  if (!isPlagiarismStatus(plagiarismStatus)) {
    back(view, "error", "Choose a Turnitin result.");
  }
  if (outcome === "NOT_SELECTED" && !comment) {
    back(view, "error", "Write the reason the participant will receive.");
  }
  if ((outcome === "PAPER" || outcome === "POSTER") && plagiarismStatus === "NOT_CHECKED") {
    back(view, "error", "Record the Turnitin check before selecting a paper or a poster.");
  }

  const before = await prisma.conferenceApplication.findUnique({ where: { id } });
  if (!before) back(view, "error", "That registration no longer exists.");
  if (before.participationCategory === "ATTENDEE") {
    back(view, "error", "Attendee registrations are confirmed from the application page.");
  }

  const checked = plagiarismStatus !== "NOT_CHECKED";
  await prisma.conferenceApplication.update({
    where: { id },
    data: {
      plagiarismStatus,
      plagiarismNotes,
      plagiarismCheckedAt: checked ? new Date() : null,
    },
  });
  await writeAuditLog({
    actorId: actor.id,
    action: "application.plagiarism",
    entityType: "ConferenceApplication",
    entityId: id,
    before: {
      plagiarismStatus: before.plagiarismStatus,
      plagiarismNotes: before.plagiarismNotes,
    },
    after: { plagiarismStatus, plagiarismNotes },
  });

  const status = organiserOutcomeStatus(outcome);
  const message = participantDecisionMessage(outcome, comment);
  let result: { emailSent: boolean; emailError?: string };
  try {
    result = await reviewConferenceApplication({
      actorId: actor.id,
      id,
      status,
      message,
      sendEmail,
      adminNotes: comment || undefined,
    });
  } catch (err) {
    back(view, "error", err instanceof Error ? err.message : "The decision was not saved.");
  }

  revalidatePath("/admin");
  revalidatePath("/admin/decisions");
  revalidatePath("/admin/applications");
  revalidatePath(`/admin/applications/${id}`);
  revalidatePath("/dashboard");

  const emailNote = !sendEmail
    ? "The update is on their dashboard."
    : result.emailSent
      ? "The email was sent."
      : `The email did not send (${result.emailError ?? "the mail server refused it"}). The update is on their dashboard.`;
  back(
    view,
    !sendEmail || result.emailSent ? "updated" : "error",
    `${before.name} is now ${applicationStatusLabel(status)}. ${emailNote}`,
  );
}
