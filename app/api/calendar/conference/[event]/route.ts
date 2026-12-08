import { conferenceCalendarEvents, conferenceIcs } from "@/lib/conference-calendar";

export async function GET(_request: Request, { params }: { params: Promise<{ event: string }> }) {
  const { event } = await params;
  const match = conferenceCalendarEvents.find(item => item.id === event);
  if (!match) return new Response("Calendar event not found", { status: 404 });
  return new Response(conferenceIcs(match), { headers: {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": `attachment; filename="invent2027-${match.id}.ics"`,
  } });
}
