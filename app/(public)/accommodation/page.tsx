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
    "Arrange your stay for IITB INV.ENT 2027. Find booking details for Lake View Residency Powai and Hotel Anantha Executive Suites in Bhandup West.",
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

      <section className="site-section is-tight" id="partner-hotels" aria-labelledby="hotels-heading">
        <div className="site-shell">
          <h2 id="hotels-heading">Recommended hotels</h2>
          <p className="lead">Contact the hotels directly for availability and reservations.</p>
          <div className="days-grid">
            <article className="day-col">
              <h3>Lake View Residency Powai</h3>
              <p>Mobile <a href="tel:+919892300669">+91 98923 00669</a></p>
              <div className="cta-row">
                <a
                  className="site-btn site-btn-ghost"
                  href="https://www.google.com/travel/hotels/entity/CgoI5aiHkarp8YoBEAE"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on Google Travel
                </a>
              </div>
            </article>
            <article className="day-col">
              <h3>{ANANTHA_HOTEL.property}</h3>
              <p>{ANANTHA_HOTEL.address.join(", ")}</p>
              <p>For reservations, contact {ANANTHA_HOTEL.contactName}.</p>
              <p>
                {ANANTHA_HOTEL.phones.map((phone, index) => (
                  <span key={phone.tel}>
                    {index > 0 && " · "}
                    <a href={`tel:${phone.tel}`}>{phone.display}</a>
                  </span>
                ))}
              </p>
              <p><a href={`mailto:${ANANTHA_HOTEL.email}`}>{ANANTHA_HOTEL.email}</a></p>
              <div className="cta-row">
                <Link className="site-btn site-btn-ghost" href="/travel#anantha">
                  View Anantha conference rates
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>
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
          <h2 id="ask-heading">Accommodation enquiries.</h2>
          <p className="lead">
            For questions about the venue or recommended hotels, contact the conference team. Please contact the hotel directly for reservations.
          </p>
          <div className="cta-row">
            <a
              className="site-btn site-btn-white"
              href={`mailto:${CONFERENCE_EMAIL}?subject=${encodeURIComponent("Accommodation enquiry · IITB INV.ENT 2027")}`}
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
