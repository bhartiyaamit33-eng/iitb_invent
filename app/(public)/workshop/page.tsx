import { conferenceWorkshops } from "@/lib/participant-plans";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHero } from "@/components/site/PageHero";
import { SiteShell } from "@/components/site/SiteShell";
import { getSiteChrome } from "@/lib/site-chrome";
import { submitHrefFor } from "@/lib/landing";
import {
  breadcrumbJsonLd,
  graphJsonLd,
  organizationJsonLd,
  pageMetadata,
} from "@/lib/seo";
import {
  CONFERENCE_EMAIL,
  EVENT_DATES,
  PROGRAMME_DAYS,
} from "@/lib/site-content";

export const dynamic = "force-dynamic";

export const metadata = pageMetadata({
  title: "Pre-conference workshops",
  description:
    "Two workshops at IITB INV.ENT on 30 January 2027: paper development and teaching entrepreneurship in the age of AI.",
  path: "/workshop",
});



export default async function WorkshopPage() {
  const { signedInName } = await getSiteChrome();
  const submitHref = submitHrefFor(Boolean(signedInName));
  const preConference = PROGRAMME_DAYS[0];

  return (
    <SiteShell crumbs={[{ href: "/workshop", label: "Workshop" }]}>
      <JsonLd
        data={graphJsonLd(
          organizationJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Workshop", path: "/workshop" },
          ]),
        )}
      />

      <PageHero
        kicker="Pre-conference · 30 January"
        title="Workshops."
        lede="Two hands-on workshops on 30 January: paper development and teaching entrepreneurship in the age of AI."
        meta={[
          "Pre-conference day · 30 January 2027",
          `Conference · ${EVENT_DATES}`,
          "Venue · IIT Bombay",
        ]}
      >
        <div className="cta-row" style={{ justifyContent: "flex-start" }}>
          <Link className="site-btn" href={submitHref} data-testid="workshop-submit-cta">
            Register as an attendee →
          </Link>
          <Link className="site-btn site-btn-ghost" href="/programme">
            See the programme
          </Link>
        </div>
      </PageHero>

      <section className="site-section is-tight" aria-labelledby="confirmed-workshops"><div className="site-shell">
        <p className="site-kicker">Saturday, 30 January 2027</p>
        <h2 id="confirmed-workshops">Research and teaching workshops</h2>
        {conferenceWorkshops.map(w => <article key={w.slug} id={w.slug} className="site-callout" style={{ scrollMarginTop: 100 }}><h3>{w.title}</h3><p>{w.time} · {w.description}</p><p>{w.facultyLinks.map((person, index) => <span key={person.href}>{index ? " and " : ""}<a href={person.href} target="_blank" rel="noopener noreferrer" style={{ color: "var(--blue)", textDecoration: "underline" }}>{person.name}</a></span>)}</p></article>)}
        <Link className="site-btn" href="/dashboard#conference-plans">Choose your workshops</Link>
      </div></section>

      <section className="site-section is-rule" aria-labelledby="day-heading">
        <div className="site-shell">
          <p className="site-kicker">{preConference.date} · 2027</p>
          <h2 id="day-heading">The pre-conference day</h2>
          <div className="days-grid">
            <article className="day-col">
              <p className="site-kicker is-blue">{preConference.kicker}</p>
              <p className="date">{preConference.date}</p>
              <h3>{preConference.title}</h3>
              <p className="lead">{preConference.lead}</p>
              <ul>
                {preConference.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
            <article className="day-col">
              <p className="site-kicker is-blue">Who it is for</p>
              <p className="date">Rooms</p>
              <h3>Small by design</h3>
              <p className="lead">
                Workshops are capped so the room can actually work. Seats are released to
                delegates who have been selected and have paid the registration fee for
                their category; choose your workshops on your dashboard.
              </p>
              <ul>
                <li>Faculty and programme designers</li>
                <li>Incubator and accelerator teams</li>
                <li>Researchers heading for a spin-out</li>
                <li>Founders and operators</li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="site-section is-rule" aria-labelledby="propose-heading">
        <div className="site-shell">
          <p className="site-kicker is-green">Proposals</p>
          <h2 id="propose-heading">Workshop proposals are closed</h2>
          <p className="lead">
            The call for papers is closed, so new workshop proposals are not being
            accepted. Confirmed sessions will appear on the programme page. Anyone can
            still register as a general attendee and pay the registration fee.
          </p>
          <div className="site-callout is-blue">
            Questions about a workshop already proposed? Write to{" "}
            <a href={`mailto:${CONFERENCE_EMAIL}`} style={{ color: "var(--blue)" }}>
              {CONFERENCE_EMAIL}
            </a>
            .
          </div>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="site-btn" href={submitHref}>
              Register as an attendee →
            </Link>
            <Link className="site-btn site-btn-ghost" href="/research">
              Read the call for papers
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
