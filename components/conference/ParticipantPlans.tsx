import { ParticipantNotice } from "@/components/site/ParticipantNotice";
import { TRAVEL_GRANT } from "@/lib/site-content";
import Link from "next/link";
import type { ConferenceApplication } from "@prisma/client";
import { saveParticipantPlans } from "@/app/(dashboard)/dashboard/plan-actions";
import { conferenceWorkshops, hostelEligible, participantNotice, presenterFormat } from "@/lib/participant-plans";
import { applicationGrantsTicket } from "@/lib/conference-access";

export function ParticipantPlans({ app, error, saved }: { app: ConferenceApplication; error?: string; saved?: string }) {
  const notice = participantNotice(app.status, app.paymentStatus);
  if (!notice) return null;
  const format = presenterFormat(app.status);
  const isPhdPresenter = Boolean(format) && app.professionalCategory === "PHD_SCHOLAR";
  const awaitingFee = app.paymentStatus === "UNPAID" && Boolean(format);
  return <section tabIndex={-1} id="conference-plans" className="my-6 rounded-xl border border-line bg-white p-6">
    {format && (awaitingFee || (applicationGrantsTicket(app) && !app.plansSavedAt)) && !error && <ParticipantNotice onDashboard message={awaitingFee ? `Your ${format} has been selected. Confirm your plans and pay your registration fee to reserve your conference place. Join fellow presenters, researchers and founders at the gala networking dinner on 30 January.` : `Your ${format} presentation is confirmed. Please tell us which workshops you’ll attend and whether you’ll join the gala networking dinner on 30 January.`} />}
    <h2 className="font-display text-2xl">Your conference plans</h2>
    <p className="mt-2 font-semibold">{format ? `${isPhdPresenter ? "PhD scholar" : "General"} presenter · ${format === "paper" ? "Paper" : "Poster"} presentation` : "Conference attendee"}</p>
    <p className="mt-2">{notice}</p>
    {error && <p role="alert">{error === "invite" ? "Please accept the attendee invitation to continue." : error === "changed" ? "Your registration changed. Review your details and save again." : "Check your contact number and tentative arrival."}</p>}
    {saved && <p role="status">Your plans have been saved.</p>}
    <form action={saveParticipantPlans} className="mt-5 grid gap-4 text-sm">
      <p>{app.name} · {app.email} · {app.institution}</p>
      <label>Contact number<input className="block rounded border p-2" name="phone" type="tel" defaultValue={app.phone} maxLength={40} required /></label>
      <label>Tentative arrival at IIT Bombay (optional, IST)<input className="block w-full rounded border p-2" name="arrival" defaultValue={app.expectedArrival ?? ""} maxLength={100} placeholder="e.g. 29 January, 7 pm" /></label>
      {app.status === "REJECTED" && <label><input type="checkbox" name="acceptInvite" required /> I accept the invitation to attend the conference.</label>}
      {format && <label><input type="checkbox" name="present" defaultChecked={app.plansSavedAt ? app.willPresent : true} /> I will present my {format}.</label>}
      <label><input type="checkbox" name="gala" defaultChecked={app.galaDinner} /> Count me in for the complimentary gala dinner on 30 January.</label>
      <p>Meet other presenters, researchers and founders over dinner after the workshops. The dinner is included in your conference registration.</p>
      {hostelEligible(app.professionalCategory, app.status) && <label><input type="checkbox" name="hostel" defaultChecked={app.needsHostel} /> Apply for complimentary hostel accommodation. The organisers review requests after registration payment and confirm rooms separately, subject to availability.</label>}
      {app.professionalCategory === "PROFESSOR" && <p>Faculty members arrange and pay for their own accommodation.</p>}
      <Link className="underline" href="/accommodation">View recommended off-campus accommodation</Link>
      <fieldset className="grid gap-2"><legend className="font-semibold">Workshops on 30 January</legend>
        {conferenceWorkshops.map(w => <label key={w.slug}><input type="checkbox" name="workshops" value={w.slug} defaultChecked={app.workshopChoices.includes(w.slug)} /> <strong>{w.title}</strong> · {w.time}<br />{w.faculty}</label>)}
      </fieldset>
      <p>Your workshop choices are requests until your registration fee is settled and a place is available. Use your conference QR code at workshop check-in.</p>
      {awaitingFee && isPhdPresenter && <aside className="rounded-lg border border-teal/30 bg-paper p-4" data-testid="phd-travel-grant">
        <h3 className="font-semibold">{TRAVEL_GRANT.name}</h3>
        <p>Eligible full-time PhD scholars at recognised Indian institutions can apply for up to {TRAVEL_GRANT.amount} towards travel to present their research. Your conference fee is payable in full.</p>
        <p>ServiceSetu provides and administers this grant independently. IIT Bombay INV.ENT takes no responsibility for applications, award decisions or payments.</p>
        <a className="underline" href={TRAVEL_GRANT.href} target="_blank" rel="noopener noreferrer">Apply to ServiceSetu Academics</a>
      </aside>}
      <button className="justify-self-start rounded bg-teal-deep px-4 py-2 text-white" type="submit">{applicationGrantsTicket(app) ? "Save my plans" : "Save plans and review fee"}</button>
    </form>
  </section>;
}
