import { withBasePath } from "@/lib/base-path";
import { conferenceWorkshops } from "@/lib/participant-plans";
import { ParticipantPlans } from "@/components/conference/ParticipantPlans";
import Link from "next/link";
import { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { ReviewLoad } from "@/components/dashboard/ReviewLoad";
import { reviewLoadForUser } from "@/lib/review-load";
import { TicketQr } from "@/components/TicketQr";
import { formatIstRange } from "@/lib/editions";
import { getNextForUser } from "@/lib/live";
import { ticketBadgeUrl } from "@/lib/ticket";
import { ConferenceStatusCard } from "@/components/conference/ConferenceStatusCard";
import { DeleteMyApplicationForm } from "@/components/conference/DeleteMyApplicationForm";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { ensureApplicationNumbers } from "@/lib/application-number";
import {
  applicationFeeDue,
  applicationGrantsTicket,
  issueEventTicketForApplication,
} from "@/lib/conference-access";

type SearchParams = Promise<{ welcome?: string; submitted?: string; plansSaved?: string; plansError?: string }>;

/** "Prof. Amber Shrivastava" stays intact. Other accounts use the first name. */
function dashboardGreeting(name: string): string {
  const clean = name.trim().replace(/\s+/g, " ");
  const titled = clean.match(/^(prof\.?|professor|dr\.?)\s+(.+)$/i);
  const titleWord = titled?.[1];
  const rest = titled?.[2];
  if (titleWord && rest) {
    const title = /^dr/i.test(titleWord) ? "Dr." : "Prof.";
    return `Hi, ${title} ${rest}`;
  }
  return `Hi, ${clean.split(" ")[0] || "there"}`;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  await ensureApplicationNumbers();
  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  const application = await prisma.conferenceApplication.findFirst({
    where: {
      OR: [{ userId: user.id }, { email: user.email }],
      edition: { isCurrent: true },
    },
    orderBy: { createdAt: "desc" },
  });

  if (application && applicationGrantsTicket(application)) {
    await issueEventTicketForApplication(application.id);
  }

  const registration = await prisma.registration.findFirst({
    where: { userId: user.id, edition: { isCurrent: true } },
    include: { edition: true },
  });
  const notices = await prisma.userNotification.findMany({
    where: {
      userId: user.id,
      // One row was created for every assignment, so a reviewer's inbox
      // filled with duplicates. The review load above is the record of
      // what is allotted and what is still pending.
      title: { not: "New research review assigned" },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 8,
  });

  const ticketReady = Boolean(
    application && applicationGrantsTicket(application) && registration,
  );

  const completeness = profile?.completeness ?? 0;
  const now = new Date();
  const nextRsvp =
    ticketReady && registration
      ? await getNextForUser(user.id, registration.editionId, now)
      : null;

  const mySchedule =
    ticketReady && registration
      ? await prisma.rsvp.findMany({
          where: {
            userId: user.id,
            status: { in: ["GOING", "WAITLISTED"] },
            session: { editionId: registration.editionId, deletedAt: null },
          },
          include: { session: true },
          orderBy: { session: { startsAt: "asc" } },
        })
      : [];

  const showProfileNudge =
    Boolean(application) && completeness < 60 && !params.welcome;

  const reviewLoad =
    user.role === Role.REVIEWER || user.role === Role.ADMIN
      ? await reviewLoadForUser(user.id)
      : null;
  const showReviewLoad =
    reviewLoad != null && (user.role === Role.REVIEWER || reviewLoad.counts.allotted > 0);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      {params.welcome ? (
        <div
          className="mb-8 rounded-xl border border-ent/30 bg-white px-5 py-4 shadow-sm"
          data-testid="welcome-account"
        >
          <p className="font-semibold text-teal-deep">Account created</p>
          <p className="mt-1 text-sm text-ink-soft">
            Logging in is not a ticket to INV.ENT. The call for papers is
            closed. Register as a general attendee and pay. The ticket follows
            payment.
          </p>
          <Link
            href="/register"
            className="mt-3 inline-block text-sm font-semibold text-teal-deep underline-offset-2 hover:underline"
          >
            Complete registration →
          </Link>
        </div>
      ) : null}

      {params.submitted || showProfileNudge ? (
        <div
          className="mb-8 rounded-xl border border-teal/30 bg-white px-5 py-4 shadow-sm"
          data-testid="profile-nudge"
        >
          <p className="font-semibold text-teal-deep">Abstract received</p>
          <p className="mt-1 text-sm text-ink-soft">
            Add a few profile details so organisers know who you are. This is
            your profile, not a ticket.
          </p>
          <Link
            href="/dashboard/profile"
            className="mt-3 inline-block text-sm font-semibold text-teal-deep underline-offset-2 hover:underline"
          >
            Complete profile →
          </Link>
        </div>
      ) : null}

      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-mute">
        Account
      </p>
      <h1 className="mt-2 font-display text-4xl tracking-wide text-teal-deep">
        {dashboardGreeting(user.name)}
      </h1>
      <p className="mt-2 text-sm text-ink-soft">
        {showReviewLoad
          ? "These counts are the applications allotted to you for the current edition. Pending includes anything you have not submitted, including drafts."
          : "An account is for submitting an abstract and managing your profile. It is not confirmation for the event."}
      </p>

      {showReviewLoad && reviewLoad ? (
        <ReviewLoad editionName={reviewLoad.editionName} {...reviewLoad.counts} showLink />
      ) : null}

      {application && (!registration || registration.edition.endsAt > now) && <ParticipantPlans app={application} error={params.plansError} saved={params.plansSaved} />}
      <NotificationsPanel
        notices={notices.map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          href: n.href,
          paymentHistory: /^\/(?:conference|colloquium)\/pay\//.test(n.href ?? ""),
          readAt: n.readAt ? n.readAt.toISOString() : null,
          createdAt: n.createdAt.toISOString(),
        }))}
      />

      {nextRsvp?.session ? (
        <p className="mt-4 rounded-lg border border-teal/30 bg-white px-4 py-3 text-sm text-ink-soft">
          Your next session:{" "}
          <strong className="text-ink">{nextRsvp.session.title}</strong>
          {nextRsvp.session.room ? `, ${nextRsvp.session.room}` : ""} ·{" "}
          {formatIstRange(nextRsvp.session.startsAt, nextRsvp.session.endsAt)} IST
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div
          className={`rounded-xl border bg-white p-5 sm:col-span-2 ${
            application && applicationFeeDue(application)
              ? "border-ent"
              : "border-line"
          }`}
          data-testid="conference-dashboard-card"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mute">
            Registration
          </p>
          {application ? (
            <>
              <ConferenceStatusCard
                applicationNumber={application.applicationNumber}
                status={application.status}
                participationCategory={application.participationCategory}
                participationOther={application.participationOther}
                paperTitle={application.paperTitle}
                paymentStatus={application.paymentStatus}
                paymentAmountPaise={application.paymentAmountPaise}
                paymentToken={application.paymentToken}
              />
              <DeleteMyApplicationForm
                id={application.id}
                name={application.name}
              />
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink-soft">
                The call for papers is closed. Register as a general attendee
                and pay. Your ticket follows payment.
              </p>
              <Link
                href="/register"
                className="mt-3 inline-block text-sm font-semibold text-teal-deep underline-offset-2 hover:underline"
              >
                Complete registration →
              </Link>
            </>
          )}
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mute">
            Profile
          </p>
          <p className="mt-2 text-3xl font-semibold text-teal-deep">{completeness}%</p>
          <p className="mt-1 text-sm text-ink-soft">completeness</p>
          <Link
            href="/dashboard/profile"
            className="mt-3 inline-block text-sm font-semibold text-teal-deep underline-offset-2 hover:underline"
          >
            Edit profile →
          </Link>
        </div>
        {ticketReady && registration ? (
          <div
            className="rounded-xl border border-line bg-white p-5"
            data-testid="event-ticket"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mute">
              Event ticket
            </p>
            <p className="mt-2 text-lg font-semibold text-ink">
              {registration.edition.name}
            </p>
            <p className="mt-1 text-sm text-ink-soft">
              Ticket{" "}
              <code className="text-teal-deep">{registration.ticketCode}</code>
            </p>
            {registration.checkedInAt ? (
              <p className="mt-1 text-sm text-ent">Checked in</p>
            ) : (
              <p className="mt-1 text-sm text-mute">Confirmed</p>
            )}
            <div className="mt-4">
              <TicketQr
                token={registration.qrToken}
                badgeUrl={ticketBadgeUrl(registration.qrToken)}
              />
            </div>
          </div>
        ) : null}
      </div>

      {ticketReady && registration && registration.edition.endsAt <= now && <section className="mt-8">
        <h2 className="font-display text-2xl">Participation certificates</h2>
        <div className="grid gap-2">
          {registration.checkedInAt && <a className="underline" href={withBasePath("/dashboard/certificates/attendance")} download>Download conference attendance certificate</a>}
          {application?.presentationVerifiedAt && (application.status === "SHORTLISTED_PAPER" || application.status === "SHORTLISTED_POSTER") && <a className="underline" href={withBasePath("/dashboard/certificates/presentation")} download>Download presentation certificate</a>}
          {mySchedule.filter(r => r.attendedAt && r.status === "GOING" && r.session.format === "WORKSHOP").map(r => <a className="underline" key={r.id} href={withBasePath(`/dashboard/certificates/${r.sessionId}`)} download>Download certificate for {r.session.title}</a>)}
        </div>
      </section>}
      {ticketReady ? (
        <section className="mt-10">
          <h2 className="font-display text-3xl tracking-wide text-teal-deep">
            My schedule
          </h2>
          {application?.workshopChoices.filter(slug => !mySchedule.some(r => r.session.workshopKey === slug)).map(slug => (
            <p className="mt-2 text-sm" key={slug}>{conferenceWorkshops.find(w => w.slug === slug)?.title} · Requested, awaiting a published session and an available place.</p>
          ))}
          {mySchedule.length === 0 && !application?.workshopChoices.length ? (
            <p className="mt-3 text-sm text-ink-soft">
              No RSVPs yet.{" "}
              <Link href="/programme" className="text-teal-deep underline">
                Browse programme
              </Link>
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {mySchedule.map((r) => (
                <li
                  key={r.id}
                  className="rounded-lg border border-line bg-white px-4 py-3 text-sm"
                >
                  <span className="font-semibold text-teal-deep">
                    {formatIstRange(r.session.startsAt, r.session.endsAt)}
                  </span>{" "}
                  - {r.session.title}
                  <span className="text-mute">
                    {" "}
                    · {r.status === "GOING" ? "Going" : `Waitlist #${r.position}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="rounded-md bg-teal-deep px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-white hover:bg-teal"
        >
          {application ? "View registration" : "Complete registration"}
        </Link>
        <Link
          href="/programme"
          className="rounded-md border border-line bg-white px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-teal-deep hover:border-teal"
        >
          Programme
        </Link>
      </div>
    </main>
  );
}
