import { conferenceWorkshops } from "./participant-plans";
import { buildIcs, googleCalendarUrl, toUtcStamp } from "./calendar";

export type ConferenceCalendarEvent = { id: string; title: string; time: string; startsAt: string; endsAt?: string; description: string };
const location = "Desai Sethi School of Entrepreneurship, IIT Bombay, Powai, Mumbai";
export const conferenceCalendarEvents: ConferenceCalendarEvent[] = [
  ...conferenceWorkshops.map(w => ({ id: w.slug, title: w.title, time: w.time, startsAt: w.startsAt, endsAt: w.endsAt, description: w.description + " Led by " + w.faculty + "." })),
  { id: "poster-session", title: "Poster session", time: "5:30–7:00 pm IST", startsAt: "2027-01-30T17:30:00+05:30", endsAt: "2027-01-30T19:00:00+05:30", description: "Poster presentations at IITB INV.ENT. Presenters should bring printed posters to DSSE by 16:30." },
  { id: "gala-networking-dinner", title: "Gala Networking Dinner", time: "7:00 pm onwards IST", startsAt: "2027-01-30T19:00:00+05:30", description: "Networking dinner at the DSSE garden. End time has not been announced." },
  { id: "research-block-1", title: "Research paper sessions, block 1", time: "9:30–11:15 am IST", startsAt: "2027-01-31T09:30:00+05:30", endsAt: "2027-01-31T11:15:00+05:30", description: "Parallel thematic tracks. Individual paper presentation times will be announced separately." },
  { id: "research-block-2", title: "Research paper sessions, block 2", time: "11:45 am–1:30 pm IST", startsAt: "2027-01-31T11:45:00+05:30", endsAt: "2027-01-31T13:30:00+05:30", description: "Parallel thematic tracks. Individual paper presentation times will be announced separately." },
];

export function conferenceGoogleUrl(event: ConferenceCalendarEvent) {
  const start = new Date(event.startsAt);
  return googleCalendarUrl({ title: "IITB INV.ENT · " + event.title, description: event.description, location, startsAt: start, endsAt: event.endsAt ? new Date(event.endsAt) : start });
}

export function conferenceIcs(event: ConferenceCalendarEvent) {
  const start = new Date(event.startsAt);
  const file = buildIcs({ uid: "invent2027-" + event.id, title: "IITB INV.ENT · " + event.title, description: event.description, location, startsAt: start, endsAt: event.endsAt ? new Date(event.endsAt) : start });
  return (event.endsAt ? file : file.replace("DTEND:" + toUtcStamp(start) + "\r\n", "")) + "\r\n";
}
