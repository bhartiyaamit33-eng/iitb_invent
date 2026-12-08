import Link from "next/link";
import {
  applicationStatusLabel,
  formatInrFromPaise,
  participationLabel,
  paymentStatusLabel,
  type ApplicationPaymentStatus,
  type ApplicationStatus,
  type ParticipationCategory,
  withGstPaise,
} from "@/lib/conference";
import {
  applicationFeeDue,
  applicationPaymentVisible,
} from "@/lib/conference-access";
import { conferencePayPath } from "@/lib/conference-server";

export type ResearchApplication = {
  id: string;
  name: string;
  applicationNumber?: string | null;
  status: ApplicationStatus;
  participationCategory: ParticipationCategory;
  participationOther: string | null;
  paperTitle: string | null;
  paymentStatus: ApplicationPaymentStatus;
  paymentAmountPaise: number;
  paymentToken: string;
};

/** Current state of the signed-in delegate's submission, plus the pay CTA. */
export function ApplicationPanel({
  application,
  signedIn,
}: {
  application: ResearchApplication;
  signedIn: boolean;
}) {
  const feeDue = applicationFeeDue(application);
  const showFee = applicationPaymentVisible(application);
  const payPath = conferencePayPath(application.paymentToken);

  return (
    <div className="site-panel" data-testid="conference-status-card">
      <p className="site-kicker is-blue">Your application</p>
      {application.applicationNumber ? (
        <p style={{ margin: "12px 0 0", fontSize: 15, color: "var(--ink-soft)" }} data-testid="application-number">
          Application number{" "}
          <strong style={{ color: "var(--navy)", letterSpacing: "0.04em" }}>
            {application.applicationNumber}
          </strong>
        </p>
      ) : null}
      <p
        className="site-serif"
        style={{ margin: "0 0 6px", fontSize: "1.9rem", color: "var(--navy)" }}
      >
        {applicationStatusLabel(application.status)}
      </p>
      <p style={{ margin: 0, fontSize: 15, color: "var(--ink-soft)" }}>
        {participationLabel(
          application.participationCategory,
          application.participationOther,
        )}
        {application.paperTitle ? ` · ${application.paperTitle}` : ""}
      </p>
      {showFee ? (
        <p style={{ margin: "8px 0 0", fontSize: 15, color: "var(--ink-soft)" }}>
          Fee: {paymentStatusLabel(application.paymentStatus)}
          {` · ${formatInrFromPaise(withGstPaise(application.paymentAmountPaise))} including GST`}
        </p>
      ) : null}

      {feeDue ? (
        <div style={{ marginTop: 24 }}>
          <p className="lead" style={{ marginBottom: 20 }}>
            Your registration fee is due. Shortlisted presenters must complete their conference plans on the dashboard before paying through IIT Bombay OnlinePay.
          </p>
          <Link
            href={application.status === "SHORTLISTED_PAPER" || application.status === "SHORTLISTED_POSTER" ? "/dashboard#conference-plans" : payPath}
            className="site-btn"
            data-testid="conference-pay-cta"
          >
            {application.status === "SHORTLISTED_PAPER" || application.status === "SHORTLISTED_POSTER" ? "Complete conference plans" : `Pay ${formatInrFromPaise(withGstPaise(application.paymentAmountPaise))}`}
          </Link>
        </div>
      ) : application.paymentStatus === "PAID" ||
        application.paymentStatus === "WAIVED" ? (
        <p className="lead" style={{ marginTop: 20, marginBottom: 0 }}>
          {application.paymentStatus === "WAIVED"
            ? "The registration fee has been waived."
            : "Payment received. Your event ticket is on the dashboard and in email."}
        </p>
      ) : (
        <p className="lead" style={{ marginTop: 20, marginBottom: 0 }}>
          Organisers are reviewing your abstract and will post the decision here and by
          email. If it is shortlisted, your proforma invoice and payment link follow.
        </p>
      )}

      {signedIn ? (
        <>
          <p style={{ marginTop: 24, marginBottom: 0, fontSize: 14 }}>
            <Link href="/dashboard" style={{ color: "var(--blue)" }}>
              Open dashboard →
            </Link>
          </p>
        </>
      ) : null}
    </div>
  );
}
