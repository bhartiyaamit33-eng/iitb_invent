"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { conferenceFeePaiseFor } from "@/lib/conference";
import { conferencePayPath } from "@/lib/conference-server";
import { applicationFeeDue, findMyConferenceApplication } from "@/lib/conference-access";
import { conferenceWorkshops, participantNotice, presenterFormat } from "@/lib/participant-plans";

export async function saveParticipantPlans(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const app = await findMyConferenceApplication({ userId: user.id, email: user.email });
  if (!app || (app.userId && app.userId !== user.id) || !participantNotice(app.status, app.paymentStatus)) redirect("/dashboard");
  const invited = app.status === "REJECTED";
  if (invited && form.get("acceptInvite") !== "yes") redirect("/dashboard?plansError=invite#conference-plans");
  const phone = String(form.get("phone") ?? "").trim();
  if (!phone || phone.length > 40) redirect("/dashboard?plansError=details#conference-plans");
  const required = [...(presenterFormat(app.status) ? ["present"] : []), "gala", ...conferenceWorkshops.map(w => w.slug)];
  if (required.some(name => !["yes", "no"].includes(String(form.get(name))))) redirect("/dashboard?plansError=details#conference-plans");
  const choices = conferenceWorkshops.filter(w => form.get(w.slug) === "yes").map(w => w.slug);
  const updated = await prisma.conferenceApplication.updateMany({
    where: { id: app.id, updatedAt: app.updatedAt, edition: { isCurrent: true, endsAt: { gt: new Date() } } },
    data: {
      userId: user.id, phone, plansSavedAt: new Date(),
      galaDinner: form.get("gala") === "yes",
      willPresent: Boolean(presenterFormat(app.status)) && form.get("present") === "yes", workshopChoices: choices,
      ...(invited ? { acceptedAttendeeInvite: true, status: "ATTENDEE" as const,
        ...(app.paymentStatus === "NOT_REQUIRED" ? { paymentStatus: "UNPAID" as const, paymentAmountPaise: Math.max(0, conferenceFeePaiseFor(app.professionalCategory) - app.discountPaise) } : {}),
      } : {}),
    },
  });
  if (!updated.count) redirect("/dashboard?plansError=changed#conference-plans");
  const saved = await prisma.conferenceApplication.findUniqueOrThrow({ where: { id: app.id } });
  redirect(applicationFeeDue(saved) ? conferencePayPath(saved.paymentToken) : "/dashboard?plansSaved=1#conference-plans");
}
