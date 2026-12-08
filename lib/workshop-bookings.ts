import { prisma } from "@/lib/db";
import { conferenceWorkshops } from "@/lib/participant-plans";

/** Apply saved requests to the session roster after settlement. Unpublished or full
 * sessions stay pending so a later dashboard visit can complete the booking. */
export async function applyWorkshopChoices(applicationId: string) {
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "ColloquiumApplication" WHERE id = ${applicationId} FOR UPDATE`;
    const app = await tx.conferenceApplication.findUniqueOrThrow({ where: { id: applicationId } });
    if (!app.userId || !app.plansSavedAt || !["PAID", "WAIVED"].includes(app.paymentStatus) ||
        !["SHORTLISTED_PAPER", "SHORTLISTED_POSTER", "ATTENDEE"].includes(app.status)) return;
    const applied = new Set(app.appliedWorkshops);
    for (const { slug } of conferenceWorkshops) {
      const wants = app.workshopChoices.includes(slug);
      if (wants === applied.has(slug)) continue;
      const session = await tx.session_.findFirst({ where: { editionId: app.editionId, workshopKey: slug, format: "WORKSHOP", isPublished: true, deletedAt: null } });
      if (!session) continue;
      await tx.$queryRaw`SELECT id FROM "Session_" WHERE id = ${session.id} FOR UPDATE`;
      const where = { userId_sessionId: { userId: app.userId, sessionId: session.id } };
      const existing = await tx.rsvp.findUnique({ where });
      if (wants) {
        if (!existing || existing.status === "CANCELLED") {
          const count = await tx.rsvp.count({ where: { sessionId: session.id, status: "GOING" } });
          const full = session.capacity !== null && count >= session.capacity;
          if (full && !session.waitlistOpen) continue;
          const tail = full ? await tx.rsvp.aggregate({ where: { sessionId: session.id, status: "WAITLISTED" }, _max: { position: true } }) : null;
          const data = { status: full ? "WAITLISTED" as const : "GOING" as const, position: full ? (tail?._max.position ?? 0) + 1 : null, deletedAt: null };
          await tx.rsvp.upsert({ where, update: data, create: { ...where.userId_sessionId, ...data } });
        }
        applied.add(slug);
      } else {
        if (existing?.attendedAt) continue;
        if (existing && existing.status !== "CANCELLED") {
          await tx.rsvp.update({ where, data: { status: "CANCELLED", position: null, deletedAt: new Date() } });
          if (existing.status === "GOING") {
            const next = await tx.rsvp.findFirst({ where: { sessionId: session.id, status: "WAITLISTED" }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] });
            if (next) await tx.rsvp.update({ where: { id: next.id }, data: { status: "GOING", position: null } });
          }
        }
        applied.delete(slug);
      }
    }
    const values = [...applied];
    if (values.join() !== app.appliedWorkshops.join()) await tx.conferenceApplication.update({ where: { id: app.id }, data: { appliedWorkshops: values } });
  });
}
