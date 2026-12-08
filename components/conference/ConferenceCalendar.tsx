import { conferenceCalendarEvents, conferenceGoogleUrl } from "@/lib/conference-calendar";
import { withBasePath } from "@/lib/base-path";

export function ConferenceCalendar() {
  return <section className="my-6 rounded-xl border border-line bg-white p-6" aria-labelledby="calendar-heading">
    <h2 id="calendar-heading" className="font-display text-2xl text-teal-deep">Add to Calendar</h2>
    <p className="mt-2 text-sm text-ink-soft">Save the events you plan to attend in Google Calendar or Apple Calendar. All times are IST. Calendar entries do not reserve workshop seats.</p>
    <details className="mt-4">
      <summary className="cursor-pointer rounded-lg bg-teal-deep px-4 py-3 font-semibold text-white">Add to Calendar</summary>
      <div className="mt-4 divide-y divide-line">
        {conferenceCalendarEvents.map(event => <div key={event.id} className="grid gap-2 py-4">
          <p className="font-semibold">{event.title}</p>
          <p className="text-sm text-ink-soft">{event.startsAt.slice(8, 10)} January 2027 · {event.time}</p>
          <div className="flex flex-wrap gap-3 text-sm">
            <a href={conferenceGoogleUrl(event)} target="_blank" rel="noopener noreferrer" className="rounded-md border border-teal-deep px-3 py-2 font-semibold text-teal-deep">Google Calendar</a>
            <a href={withBasePath(`/api/calendar/conference/${event.id}`)} download className="rounded-md border border-teal-deep px-3 py-2 font-semibold text-teal-deep">Apple Calendar (.ics)</a>
          </div>
        </div>)}
      </div>
    </details>
  </section>;
}
