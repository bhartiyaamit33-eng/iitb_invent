"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { conferenceFeePaiseFor } from "@/lib/conference";
import { conferencePayPath } from "@/lib/conference-server";
import { applicationFeeDue, findMyConferenceApplication } from "@/lib/conference-access";
import { conferenceWorkshops, hostelEligible, participantNotice, presenterFormat } from "@/lib/participant-plans";

export async function saveParticipantPlans(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const app = await findMyConferenceApplication({ userId: user.id, email: user.email });
  if (!app || (app.userId && app.userId !== user.id) || !participantNotice(app.status, app.paymentStatus)) redirect("/dashboard");
  const invited = app.status === "REJECTED";
  if (invited && form.get("acceptInvite") !== "on") redirect("/dashboard?plansError=invite#conference-plans");
  const phone = String(form.get("phone") ?? "").trim();
  const arrival = String(form.get("arrival") ?? "").trim();
  if (!phone || phone.length > 40 || arrival.length > 100) redirect("/dashboard?plansError=details#conference-plans");
  const choices = conferenceWorkshops.filter(w => form.getAll("workshops").includes(w.slug)).map(w => w.slug);
  const updated = await prisma.conferenceApplication.updateMany({
    where: { id: app.id, updatedAt: app.updatedAt, edition: { isCurrent: true, endsAt: { gt: new Date() } } },
    data: {
      userId: user.id, phone, expectedArrival: arrival || null, plansSavedAt: new Date(),
      galaDinner: form.has("gala"), needsHostel: hostelEligible(app.professionalCategory, app.status) && form.has("hostel"),
      willPresent: Boolean(presenterFormat(app.status)) && form.has("present"), workshopChoices: choices,
      ...(invited ? { acceptedAttendeeInvite: true, status: "ATTENDEE" as const,
        ...(app.paymentStatus === "NOT_REQUIRED" ? { paymentStatus: "UNPAID" as const, paymentAmountPaise: Math.max(0, conferenceFeePaiseFor(app.professionalCategory) - app.discountPaise) } : {}),
      } : {}),
    },
  });
  if (!updated.count) redirect("/dashboard?plansError=changed#conference-plans");
  const saved = await prisma.conferenceApplication.findUniqueOrThrow({ where: { id: app.id } });
  redirect(applicationFeeDue(saved) ? conferencePayPath(saved.paymentToken) : "/dashboard?plansSaved=1#conference-plans");
}
