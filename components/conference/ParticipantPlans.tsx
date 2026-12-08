import { ParticipantNotice } from "@/components/site/ParticipantNotice";
import { TRAVEL_GRANT } from "@/lib/site-content";
import Link from "next/link";
import type { ConferenceApplication } from "@prisma/client";
import { ParticipantPlanForm } from "./ParticipantPlanForm";
import type { ReactNode } from "react";
import { conferenceWorkshops, participantNotice, presenterFormat } from "@/lib/participant-plans";
import { applicationGrantsTicket } from "@/lib/conference-access";

function YesNo({ name, question, value }: { name: string; question: ReactNode; value?: boolean }) {
  return <fieldset className="grid gap-2 border-b border-line pb-4"><legend className="font-semibold text-ink">{question}</legend><div className="flex flex-wrap gap-3">{["yes", "no"].map(answer => <label key={answer} className="flex min-w-24 cursor-pointer items-center gap-2 rounded-lg border border-line px-4 py-3 has-[:checked]:border-teal-deep has-[:checked]:bg-paper"><input type="radio" name={name} value={answer} defaultChecked={value === (answer === "yes")} required />{answer === "yes" ? "Yes" : "No"}</label>)}</div></fieldset>;
}

export function ParticipantPlans({ app, error, saved }: { app: ConferenceApplication; error?: string; saved?: string }) {
  const notice = participantNotice(app.status, app.paymentStatus);
  if (!notice) return null;
  const format = presenterFormat(app.status);
  const isPhdPresenter = Boolean(format) && app.professionalCategory === "PHD_SCHOLAR";
  const awaitingFee = app.paymentStatus === "UNPAID" && Boolean(format);
  const initial = Boolean(app.plansSavedAt);
  const invitation = app.status === "REJECTED";
  const requiredChoices = [...(format ? ["present"] : []), "gala", ...conferenceWorkshops.map(w => w.slug), ...(invitation ? ["acceptInvite"] : [])];
  return <section tabIndex={-1} id="conference-plans" className="my-6 rounded-xl border border-line bg-white p-6">
    {format && (awaitingFee || (applicationGrantsTicket(app) && !app.plansSavedAt)) && !error && <ParticipantNotice onDashboard message={awaitingFee ? `Your ${format} has been selected. Confirm your plans and pay your registration fee to reserve your conference place. Join fellow presenters, researchers and founders at the Gala Networking Dinner on 30 January.` : `Your ${format} presentation is confirmed. Please tell us which workshops you’ll attend and whether you’ll join the Gala Networking Dinner on 30 January.`} />}
    <h2 className="font-display text-2xl">Your conference plans</h2>
    <p className="mt-2 font-semibold">{format ? `${isPhdPresenter ? "PhD scholar" : "General"} presenter · ${format === "paper" ? "Paper" : "Poster"} presentation` : "Conference attendee"}</p>
    <p className="mt-2">{notice}</p>
    {error && <p role="alert">{error === "invite" ? "Please accept the attendee invitation to continue." : error === "changed" ? "Your registration changed. Review your details and save again." : "Answer every Yes/No question and check your contact number."}</p>}
    {saved && <p role="status">Your plans have been saved.</p>}
    <p className="mt-3 rounded-lg border border-teal/30 bg-paper p-3 font-semibold text-sm">{applicationGrantsTicket(app) ? "Review your conference plans. Answer Yes or No for every question." : "Completing this form is compulsory before proceeding to payment. Answer Yes or No for every question."}</p>
    <ParticipantPlanForm requiredChoices={requiredChoices} initialReady={initial && Boolean(app.phone.trim()) && !invitation} invitation={invitation}>
      <p>{app.name} · {app.email} · {app.institution}</p>
      <label>Contact number<input className="block rounded border p-2" name="phone" type="tel" defaultValue={app.phone} maxLength={40} required /></label>
      {invitation && <YesNo name="acceptInvite" question="Do you accept the invitation to attend the conference?" />}
      {format && <YesNo name="present" question={`Will you present your ${format}?`} value={initial ? app.willPresent : undefined} />}
      <YesNo name="gala" question="Will you attend the Gala Networking Dinner on 30 January?" value={initial ? app.galaDinner : undefined} />
      <p>Meet other presenters, researchers and founders over dinner after the workshops. The dinner is included in your conference registration.</p>
      <p>All participants must arrange and pay for their own accommodation. The conference does not provide accommodation.</p>
      <Link className="underline" href="/accommodation">View recommended off-campus accommodation</Link>
      <h3 className="text-base font-semibold">Workshops · Saturday, 30 January 2027</h3>
      {conferenceWorkshops.map(w => <div key={w.slug} className="grid gap-2">
        <h4><Link className="font-semibold text-teal-deep underline" href={`/workshop#${w.slug}`} target="_blank" rel="noopener noreferrer">{w.title}</Link></h4>
        <p>{w.time} · {w.description}</p>
        <p>{w.facultyLinks.map((person, index) => <span key={person.href}>{index > 0 ? " and " : ""}<a className="underline text-teal-deep" href={person.href} target="_blank" rel="noopener noreferrer">{person.name}</a></span>)}</p>
        <YesNo name={w.slug} question="Will you attend this workshop?" value={initial ? app.workshopChoices.includes(w.slug) : undefined} />
      </div>)}
      <p>Your workshop choices are requests until your registration fee is settled and a place is available. Use your conference QR code at workshop check-in.</p>
      {awaitingFee && isPhdPresenter && <aside className="rounded-lg border border-teal/30 bg-paper p-4" data-testid="phd-travel-grant">
        <h3 className="font-semibold">{TRAVEL_GRANT.name}</h3>
        <p>Eligible full-time PhD scholars at recognised Indian institutions can apply for up to {TRAVEL_GRANT.amount} towards travel to present their research. Your conference fee is payable in full.</p>
        <p>ServiceSetu provides and administers this grant independently. IIT Bombay INV.ENT takes no responsibility for applications, award decisions or payments.</p>
        <a className="underline" href={TRAVEL_GRANT.href} target="_blank" rel="noopener noreferrer">Apply to ServiceSetu Academics</a>
      </aside>}
    </ParticipantPlanForm>
  </section>;
}
