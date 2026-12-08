import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHero } from "@/components/site/PageHero";
import { SiteShell } from "@/components/site/SiteShell";
import {
  breadcrumbJsonLd,
  graphJsonLd,
  organizationJsonLd,
  pageMetadata,
  VENUE,
} from "@/lib/seo";
import {
  ACCOMMODATION_INTRO,
  ANANTHA_HOTEL,
  CONFERENCE_EMAIL,
  EVENT_DATES,
} from "@/lib/site-content";

export const metadata = pageMetadata({
  title: "Accommodation",
  description:
    "Where to stay for IITB INV.ENT 2027: complimentary hostel stays for eligible attendees and presenters, and partner rates at Anantha Hotels in Bhandup West. 30-31 January 2027.",
  path: "/accommodation",
});

export default function AccommodationPage() {
  return (
    <SiteShell crumbs={[{ href: "/accommodation", label: "Accommodation" }]}>
      <JsonLd
        data={graphJsonLd(
          organizationJsonLd(),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Accommodation", path: "/accommodation" },
          ]),
        )}
      />

      <PageHero
        kicker="Where to stay"
        title="Accommodation."
        lede={ACCOMMODATION_INTRO}
        meta={[`Conference · ${EVENT_DATES}`, `Venue · ${VENUE.formatted}`]}
      />

      <section className="site-section is-tight"><div className="site-shell">
        <h2>Complimentary hostel accommodation</h2>
        <p className="lead">If you would like a room, select the hostel option in your conference dashboard before paying your registration fee. The organisers will review your request after payment and confirm your room separately, subject to availability.</p>
        <Link className="site-btn" href="/dashboard#conference-plans">Request hostel accommodation</Link>
      </div></section>
      <section className="site-section is-rule" id="partner-hotels"><div className="site-shell">
        <h2>Partner hotels</h2>
        <p className="lead">If you’re arranging your own stay, book directly with the hotel and ask for the IIT Bombay INV.ENT rate.</p>
        <h3>{ANANTHA_HOTEL.property}</h3>
        <p>{ANANTHA_HOTEL.address.join(", ")}</p>
        <p>Reservations: {ANANTHA_HOTEL.contactName} · {ANANTHA_HOTEL.phones.map(phone => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.display} </a>)}</p>
        <a href={`mailto:${ANANTHA_HOTEL.email}`}>{ANANTHA_HOTEL.email}</a>
        <div className="cta-row"><Link className="site-btn site-btn-ghost" href="/travel#anantha">View partner room rates</Link></div>
      </div></section>
      <section className="site-section is-rule" aria-labelledby="campus-heading">
        <div className="site-shell">
          <p className="site-kicker">On the day</p>
          <h2 id="campus-heading">Getting to the venue</h2>
          <p className="lead">
            Sessions run at the Desai Sethi School of Entrepreneurship, DSSE Building, IIT
            Bombay, Powai, Mumbai 400076. Nearest entrance: IIT Bombay Main Gate. Bring
            photo ID — campus access is checked at the gate.
          </p>
          <div className="cta-row" style={{ justifyContent: "flex-start" }}>
            <Link className="site-btn site-btn-ghost" href="/travel">
              Travel and directions →
            </Link>
            <Link className="site-btn site-btn-ghost" href="/programme">
              Programme
            </Link>
          </div>
        </div>
      </section>

      <section className="site-section is-blue" aria-labelledby="ask-heading">
        <div className="site-shell" style={{ position: "relative" }}>
          <h2 id="ask-heading">Ask about a room.</h2>
          <p className="lead">
            For a question about your hostel request, include your name and registration number.
          </p>
          <div className="cta-row">
            <a
              className="site-btn site-btn-white"
              href={`mailto:${CONFERENCE_EMAIL}?subject=${encodeURIComponent("Accommodation request · IITB INV.ENT 2027")}`}
              data-testid="accommodation-mail-cta"
            >
              {CONFERENCE_EMAIL} →
            </a>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
