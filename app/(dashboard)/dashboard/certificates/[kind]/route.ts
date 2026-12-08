import { getCurrentUser } from "@/lib/auth/session";
import { applicationGrantsTicket, findMyConferenceApplication } from "@/lib/conference-access";
import { prisma } from "@/lib/db";
import { presenterFormat } from "@/lib/participant-plans";
import { siteOrigin } from "@/lib/ticket";

const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  const { kind } = await params;
  const app = await findMyConferenceApplication({ userId: user.id, email: user.email });
  if (!app || app.userId !== user.id || !applicationGrantsTicket(app)) return new Response(null, { status: 404 });
  const ticket = await prisma.registration.findUnique({ where: { userId_editionId: { userId: user.id, editionId: app.editionId } }, include: { edition: true } });
  if (!ticket || ticket.deletedAt || ticket.status !== "CONFIRMED" || ticket.edition.endsAt > new Date()) return new Response(null, { status: 404 });
  let activity: string | null = null;
  if (kind === "attendance" && ticket.checkedInAt) activity = "attended the conference";
  const format = presenterFormat(app.status);
  if (kind === "presentation" && format && app.presentationVerifiedAt) activity = `gave a ${format} presentation${app.paperTitle ? ` entitled “${app.paperTitle}”` : ""}`;
  if (kind !== "attendance" && kind !== "presentation") {
    const attended = await prisma.rsvp.findFirst({ where: { userId: user.id, sessionId: kind, status: "GOING", deletedAt: null, attendedAt: { not: null }, session: { editionId: app.editionId, format: "WORKSHOP" } }, include: { session: true } });
    if (attended) activity = `attended the workshop “${attended.session.title}”`;
  }
  if (!activity) return new Response(null, { status: 404 });
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Certificate of participation</title><style>@page{size:A4 landscape;margin:15mm}body{color:#14213d;font:19px Georgia,serif;text-align:center}main{border:2px solid #14213d;padding:6%}img{max-width:280px}p{line-height:1.6}h1{font-size:36px}</style><main><img src="${escape(siteOrigin())}/assets/groww-foundation-presents-iit-bombay-invent.png" alt="Groww Foundation presents IIT Bombay INV.ENT"><h1>Certificate of participation</h1><p>This certifies that</p><h2>${escape(app.name)}</h2><p>${escape(activity)} at ${escape(ticket.edition.name)}.</p><p>Desai Sethi School of Entrepreneurship · IIT Bombay</p><small>Registration ${escape(ticket.ticketCode)}</small></main></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Disposition": 'attachment; filename="INV-ENT-certificate.html"', "Cache-Control": "private, no-store" } });
}
