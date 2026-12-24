import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/site/PageHero";
import { SiteShell } from "@/components/site/SiteShell";
import { getCurrentUser } from "@/lib/auth/session";
import { findMyConferenceApplication } from "@/lib/conference-access";
import { LOGIN_TO_SUBMIT_HREF } from "@/lib/landing";
import { EVENT_DATES } from "@/lib/site-content";
import { noIndex, pageMetadata } from "@/lib/seo";
import { SubmissionForm } from "../research/SubmissionForm";
import {
  REGISTRATION_PAUSED_MESSAGE,
  isConferenceRegistrationPaused,
} from "@/lib/registration-pause";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Register as an attendee",
    description:
      "Register for IITB INV.ENT 2027 as a general attendee and pay the registration fee. The call for papers is closed.",
    path: "/register",
  }),
  ...noIndex,
};

function errorMessage(error: string) {
  if (error === "not_found") return "That registration was not found.";
  if (error === "missing") return "Missing registration.";
  return error;
}

/** Where people land after logging in: the registration form, or where their registration stands. */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const user = await getCurrentUser();
  const paused = isConferenceRegistrationPaused();

  const application = user
    ? await findMyConferenceApplication({
        userId: user.id,
        email: user.email,
      }).catch((err) => {
        console.error("[register] lookup", err);
        return null;
      })
    : null;
  if (application) redirect("/dashboard");
  if (paused) {
    return (
      <SiteShell crumbs={[{ href: "/register", label: "Registration" }]}>
        <PageHero
          kicker="Registration · paused"
          title="Registration is paused"
          lede={REGISTRATION_PAUSED_MESSAGE}
          meta={[
            `Conference · ${EVENT_DATES}`,
            "Venue · IIT Bombay, Mumbai",
            "General registration · paused",
          ]}
        />
        <section className="site-section is-tight" id="submit" data-testid="conference-submit">
          <div className="site-shell" style={{ maxWidth: 820 }}>
            <p className="site-alert" role="status" data-testid="registration-paused">
              {REGISTRATION_PAUSED_MESSAGE}{" "}
              <Link href="/login">Log in</Link>
            </p>
            <p className="site-form-fine">
              Questions: support@iitbinvent.com
            </p>
          </div>
        </section>
      </SiteShell>
    );
  }
  if (!user) redirect(LOGIN_TO_SUBMIT_HREF);

  return (
    <SiteShell crumbs={[{ href: "/register", label: "Registration" }]}>
      <PageHero
        kicker="Registration · open"
        title="Register as an attendee"
        lede="The call for papers is closed. Register as a general attendee, pay when you finish, and receive a proforma invoice by email."
        meta={[
          `Conference · ${EVENT_DATES}`,
          "Venue · IIT Bombay, Mumbai",
          "General registration · open",
        ]}
      />
      <section className="site-section is-tight" id="submit" data-testid="conference-submit">
        <div className="site-shell" style={{ maxWidth: 820 }}>
          {error ? (
            <p className="site-alert is-error" role="alert">
              {errorMessage(error)}
            </p>
          ) : null}

          <SubmissionForm defaultName={user.name} defaultEmail={user.email} />

          <p className="site-form-fine">
            The call for papers is closed. Fees are on the{" "}
            <Link href="/research" style={{ textDecoration: "underline" }}>
              research page
            </Link>
            . Questions: support@iitbinvent.com
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
