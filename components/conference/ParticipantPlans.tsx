import Link from "next/link";
import type { ConferenceApplication } from "@prisma/client";
import { saveParticipantPlans } from "@/app/(dashboard)/dashboard/plan-actions";
import { conferenceWorkshops, hostelEligible, participantNotice, presenterFormat } from "@/lib/participant-plans";
import { applicationGrantsTicket } from "@/lib/conference-access";

export function ParticipantPlans({ app, error, saved }: { app: ConferenceApplication; error?: string; saved?: string }) {
  const notice = participantNotice(app.status, app.paymentStatus);
  if (!notice) return null;
  const format = presenterFormat(app.status);
  return <section id="conference-plans" className="my-6 rounded-xl border border-line bg-white p-6">
    <h2 className="font-display text-2xl">Your conference plans</h2>
    <p className="mt-2">{notice}</p>
    {error && <p role="alert">{error === "invite" ? "Please accept the attendee invitation to continue." : error === "changed" ? "Your registration changed. Review your details and save again." : "Check your contact number and tentative arrival."}</p>}
    {saved && <p role="status">Your plans have been saved.</p>}
    <form action={saveParticipantPlans} className="mt-5 grid gap-4 text-sm">
      <p>{app.name} · {app.email} · {app.institution}</p>
      <label>Contact number<input className="block rounded border p-2" name="phone" type="tel" defaultValue={app.phone} maxLength={40} required /></label>
      <label>Tentative arrival at IIT Bombay (optional, IST)<input className="block w-full rounded border p-2" name="arrival" defaultValue={app.expectedArrival ?? ""} maxLength={100} placeholder="e.g. 29 January, 7 pm" /></label>
      {app.status === "REJECTED" && <label><input type="checkbox" name="acceptInvite" required /> I accept the invitation to attend the conference.</label>}
      {format && <label><input type="checkbox" name="present" defaultChecked={app.plansSavedAt ? app.willPresent : true} /> I will present my {format}.</label>}
      <label><input type="checkbox" name="gala" defaultChecked={app.galaDinner} /> I will attend the complimentary gala dinner on 30 January.</label>
      {hostelEligible(app.professionalCategory) && <label><input type="checkbox" name="hostel" defaultChecked={app.needsHostel} /> Request free student hostel accommodation.</label>}
      <Link className="underline" href="/accommodation">View recommended off-campus accommodation</Link>
      <fieldset className="grid gap-2"><legend className="font-semibold">Workshops on 30 January</legend>
        {conferenceWorkshops.map(w => <label key={w.slug}><input type="checkbox" name="workshops" value={w.slug} defaultChecked={app.workshopChoices.includes(w.slug)} /> {w.title}</label>)}
      </fieldset>
      <p>Your workshop choices are requests until your registration fee is settled and a place is available. Use your conference QR code at workshop check-in.</p>
      <button className="justify-self-start rounded bg-teal-deep px-4 py-2 text-white" type="submit">{applicationGrantsTicket(app) ? "Save my plans" : "Save plans and review fee"}</button>
    </form>
  </section>;
}
