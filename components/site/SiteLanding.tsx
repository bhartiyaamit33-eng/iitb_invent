import Image from "next/image";
import Link from "next/link";
import { LogoReel, LogoWall } from "./LogoWall";
import { PhotoLanes } from "./PhotoLanes";
import { withBasePath } from "@/lib/base-path";
import { CtaOrbits, IntersectField, LineIcon, NavyGeometry } from "./decor";
import { submitHrefFor, type LandingStat } from "@/lib/landing";
import {
  isConferenceRegistrationPaused,
  registrationStatusNote,
} from "@/lib/registration-pause";
import {
  AUDIENCE,
  EVENT_DATES_SHORT,
  HERO_HEADLINE_ACCENT,
  HERO_HEADLINE_LEAD,
  HOME_AUDIENCES,
  HOME_BRIDGE,
  HOME_QUOTE,
  PARTNERS,
} from "@/lib/site-content";

export function SiteLanding({
  signedInName,
  stats,
}: {
  signedInName: string | null;
  stats: LandingStat[];
}) {
  const submitHref = submitHrefFor(Boolean(signedInName));
  const registerHref = signedInName ? "/dashboard" : submitHref;
  const paused = isConferenceRegistrationPaused();
  const statusNote = registrationStatusNote();

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="landing-hero" id="top" aria-labelledby="hero-heading" data-testid="hero">
        <IntersectField />
        <p className="hero-pole is-right">
          <b>
            Entrepreneurship
            <br />
            Research
          </b>
        </p>
        <div className="landing-hero-copy">
          <Image src={withBasePath("/assets/iitb-invent-sponsored.png")} alt="Groww Foundation presents IIT Bombay INV.ENT, organised by DSSE, IIT Bombay" width={2700} height={846} sizes="(max-width: 640px) 90vw, 576px" className="mx-auto mb-6 h-auto w-full max-w-xl" priority data-testid="conference-sponsor-logo" />
          <h1 id="hero-heading">
            {HERO_HEADLINE_LEAD}
            <span className="accent">{HERO_HEADLINE_ACCENT}</span>
          </h1>
          <p className="hero-meta">{EVENT_DATES_SHORT.replace("JAN", "JANUARY")}</p>
          <p className="hero-deadline" data-testid="registration-status">
            {statusNote}
          </p>
          <div className="cta-row" data-testid="cta-hero">
            <Link className="site-btn" href={registerHref} data-testid="hero-register">
              Register
            </Link>
            <Link className="site-btn site-btn-ghost" href="/about" data-testid="hero-know-more">
              Know more
            </Link>
          </div>
          <LogoReel orgs={PARTNERS} />
        </div>
        <p className="hero-pole is-left">
          <b>
            Venture
            <br />
            Practice
          </b>
        </p>
      </section>

      <PhotoLanes />

      {/* ── Statement ───────────────────────────────────────────────── */}
      <section id="about" className="site-section is-rule" data-testid="home-statement">
        <div className="site-shell">
          <div className="home-statement">
            <blockquote>“{HOME_QUOTE}”</blockquote>
            <p className="home-statement-body">{HOME_BRIDGE}</p>
            <p className="home-statement-more">
              <Link href="/about">Know more about IITB INV.ENT</Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── Who it is for ───────────────────────────────────────────── */}
      <section className="site-section is-rule" id="programme" data-testid="home-audiences">
        <div className="site-shell">
          <div className="days-grid">
            {HOME_AUDIENCES.map((group) => (
              <article className="day-col is-plain" key={group.id}>
                <h2>{group.title}</h2>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── DSSE scoreboard ─────────────────────────────────────────── */}
      <section className="site-section is-navy is-ecosystem">
        <NavyGeometry />
        <div className="site-shell ecosystem-row" style={{ position: "relative" }}>
          <div className="ecosystem-copy">
            <p className="ecosystem-school">Desai Sethi School of Entrepreneurship</p>
            <h2 className="ecosystem-title">The ecosystem behind the conference</h2>
          </div>
          <div className="stats-grid" data-testid="landing-stats">
            {stats.map((stat) => (
              <div className="stat-block" key={`${stat.value}-${stat.label}`}>
                <b>{stat.value}</b>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Audience ─────────────────────────────────────────────────── */}
      <section className="site-section" id="audience">
        <div className="site-shell">
          <p className="site-kicker">Audience</p>
          <h2>Who’s in the room?</h2>
          <p className="lead">
            IITB INV.ENT brings together the people who study entrepreneurship and the
            people who live it.
          </p>
          <div className="room-grid is-five">
            {AUDIENCE.map((item) => (
              <div className="room-item" key={item.id}>
                <LineIcon name={item.icon} />
                <p>{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Partners ────────────────────────────────────────────────── */}
      <section className="site-section is-rule" id="sponsors" data-testid="landing-sponsors">
        <div className="site-shell">
          <h2>Our Partners</h2>
          <LogoWall orgs={PARTNERS} testId="partner-wall" logosOnly />
          <div className="partner-aside">
            <article data-testid="landing-joe">
              <p className="site-kicker is-green">Publication partner</p>
              <h3>The Journal of Entrepreneurship</h3>
              <p>
                JoE is the publication partner for IITB INV.ENT 2027. Authors of the
                best selected entrepreneurship papers may submit. Papers are reviewed
                as regular submissions, and publication is not assured.
              </p>
              <Link href="/sponsors#journals">How submission works →</Link>
            </article>
            <article>
              <p className="site-kicker is-blue">30 January</p>
              <h3>Gala dinner and networking</h3>
              <p>Continue the day’s conversations over dinner with researchers, founders and fellow presenters. Dinner is included with conference registration.</p>
              <Link href={registerHref}>Confirm your attendance →</Link>
            </article>
          </div>
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────────────────────── */}
      <section className="site-section is-blue" id="register">
        <CtaOrbits />
        <div className="site-shell" style={{ position: "relative" }}>
          <h2>
            Come build
            <br />
            the conversation.
          </h2>
          <p className="lead">
            {paused
              ? "New conference registration is paused while the site is being migrated. Existing registrants can still log in."
              : "The call for papers is closed. Researchers, founders, investors, incubators, students and operators can still register as general attendees and pay."}
          </p>
          <p className="lead">That’s IITB INV.ENT.</p>
          <div className="cta-row" data-testid="cta-register">
            <Link className="site-btn site-btn-white" href={registerHref}>
              Register →
            </Link>
            <Link className="site-btn site-btn-white" href="/research">
              Call for papers
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
