import Link from "next/link";
import type { ApplicationStatus, Prisma } from "@prisma/client";
import { DecisionForm } from "@/components/admin/DecisionForm";
import { Badge, Empty, Notice, PageHeader } from "@/components/admin/ui";
import { applicationTone, istDateTime, plagiarismTone, plural } from "@/lib/admin/format";
import { applicationStatusLabel, participationLabel, type OrganiserOutcome } from "@/lib/conference";
import { prisma } from "@/lib/db";
import { PLAGIARISM_LABELS, savedReviewChoiceLabel } from "@/lib/review-flow";

export const dynamic = "force-dynamic";

const VIEWS: {
  key: string;
  label: string;
  where: Prisma.ConferenceApplicationWhereInput;
}[] = [
  {
    key: "awaiting",
    label: "Ready to decide",
    where: { status: "RECEIVED", reviews: { some: { status: "COMPLETED" } } },
  },
  {
    key: "selected",
    label: "Selected",
    where: { status: { in: ["SHORTLISTED_PAPER", "SHORTLISTED_POSTER"] } },
  },
  {
    key: "declined",
    label: "Not selected",
    where: { status: "REJECTED" },
  },
  {
    key: "all",
    label: "All with a review",
    where: { reviews: { some: { status: "COMPLETED" } } },
  },
];

function outcomeFor(status: ApplicationStatus): OrganiserOutcome | "" {
  if (status === "SHORTLISTED_PAPER") return "PAPER";
  if (status === "SHORTLISTED_POSTER") return "POSTER";
  if (status === "REJECTED") return "NOT_SELECTED";
  return "";
}

export default async function AdminDecisionsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string; updated?: string; error?: string }>;
}) {
  const { view, q, updated, error } = await searchParams;
  const current = VIEWS.find((item) => item.key === view) ?? VIEWS[0]!;
  const query = q?.trim() ?? "";
  const edition = await prisma.edition.findFirst({
    where: { isCurrent: true },
    select: { id: true, name: true },
  });

  if (!edition) {
    return (
      <div className="adm-page">
        <PageHeader title="Decisions" />
        <Empty title="No current edition">
          Mark an edition as current on the{" "}
          <Link className="adm-link" href="/admin/editions">
            Editions
          </Link>{" "}
          page.
        </Empty>
      </div>
    );
  }

  const base: Prisma.ConferenceApplicationWhereInput = {
    editionId: edition.id,
    participationCategory: { not: "ATTENDEE" },
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { paperTitle: { contains: query, mode: "insensitive" } },
            { applicationNumber: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [applications, counts] = await Promise.all([
    prisma.conferenceApplication.findMany({
      where: { AND: [base, current.where] },
      include: {
        reviews: {
          include: { reviewer: { select: { name: true, email: true } } },
          orderBy: [{ submittedAt: "desc" }, { assignedAt: "asc" }],
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    Promise.all(VIEWS.map((item) => prisma.conferenceApplication.count({ where: { AND: [base, item.where] } }))),
  ]);

  const tabHref = (key: string) => {
    const params = new URLSearchParams();
    if (key !== "awaiting") params.set("view", key);
    if (query) params.set("q", query);
    const search = params.toString();
    return `/admin/decisions${search ? `?${search}` : ""}`;
  };

  return (
    <div className="adm-page">
      <PageHeader
        title="Decisions"
        description={`Reviews for ${edition.name}. Read each reviewer's comments, record Turnitin and your own comment, then email the participant whether they are selected for a paper, a poster, or not selected.`}
      />

      {updated ? <Notice tone="good" testId="decision-updated">{updated}</Notice> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}

      <section className="adm-panel is-flush">
        <div className="adm-panel-body" style={{ paddingTop: 14 }}>
          <div className="adm-toolbar">
            <nav className="adm-tabs" aria-label="Filter decisions">
              {VIEWS.map((item, index) => (
                <Link key={item.key} href={tabHref(item.key)} aria-current={item.key === current.key ? "true" : undefined}>
                  {item.label} <span className="count">{counts[index]}</span>
                </Link>
              ))}
            </nav>
            <form className="adm-search" role="search">
              {current.key !== "awaiting" ? <input type="hidden" name="view" value={current.key} /> : null}
              <input
                className="adm-input"
                name="q"
                defaultValue={query}
                placeholder="Name, email, title or application number"
                aria-label="Search decisions"
              />
              <button type="submit" className="adm-btn">
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {applications.length === 0 ? (
        <Empty title="Nothing in this view">
          {current.key === "awaiting"
            ? "Submissions appear here after a reviewer submits a recommendation."
            : "Try another tab or clear the search."}
        </Empty>
      ) : (
        <div className="adm-stack" data-testid="decisions-list">
          <p className="adm-hint">
            Showing {plural(applications.length, "submission")}
            {applications.length === 200 ? ". The list stops at 200." : "."}
          </p>
          {applications.map((application) => (
            <article key={application.id} className="adm-panel" data-testid={`decision-${application.id}`}>
              <div className="adm-panel-head">
                <div>
                  <h2 className="adm-panel-title">
                    <Link className="adm-link" href={`/admin/applications/${application.id}`}>
                      {application.applicationNumber ? `${application.applicationNumber} · ` : ""}
                      {application.name}
                    </Link>
                  </h2>
                  <p className="adm-panel-note">
                    {application.email}
                    {application.paperTitle ? ` · ${application.paperTitle}` : ""}
                    {` · ${participationLabel(application.participationCategory, application.participationOther)}`}
                  </p>
                </div>
                <div className="adm-actions">
                  <Badge tone={applicationTone(application.status)}>{applicationStatusLabel(application.status)}</Badge>
                  <Badge tone={plagiarismTone(application.plagiarismStatus)}>
                    {PLAGIARISM_LABELS[application.plagiarismStatus]}
                  </Badge>
                </div>
              </div>
              <div className="adm-panel-body">
                <h3 className="adm-label" style={{ marginBottom: 8 }}>
                  Reviews
                </h3>
                {application.reviews.length === 0 ? <p className="adm-hint">No reviews submitted.</p> : null}
                <ul className="adm-list">
                  {application.reviews.map((review) => (
                    <li key={review.id} style={{ display: "block" }} data-testid={`review-${review.id}`}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                        <strong>{review.reviewer.name}</strong>
                        <Badge tone={review.status === "COMPLETED" ? "good" : "neutral"}>
                          {review.status === "COMPLETED" ? savedReviewChoiceLabel(review) : "Not submitted"}
                        </Badge>
                      </div>
                      <span className="adm-sub">{review.reviewer.email}</span>
                      {review.submittedAt ? (
                        <span className="adm-sub">Submitted {istDateTime(review.submittedAt)}</span>
                      ) : null}
                      {review.status === "COMPLETED" ? (
                        <dl className="adm-dl" style={{ marginTop: 10 }}>
                          <div>
                            <dt>Comments for the participant</dt>
                            <dd style={{ whiteSpace: "pre-wrap" }}>{review.publicComments || "No comments"}</dd>
                          </div>
                          <div>
                            <dt>Confidential, stays with the organisers</dt>
                            <dd style={{ whiteSpace: "pre-wrap" }}>{review.confidentialComments || "No comments"}</dd>
                          </div>
                        </dl>
                      ) : null}
                    </li>
                  ))}
                </ul>

                {application.adminNotes ? (
                  <p className="adm-hint" style={{ marginTop: 14, whiteSpace: "pre-wrap" }}>
                    Notes on file, kept for organisers: {application.adminNotes}
                  </p>
                ) : null}
                <div style={{ marginTop: 18 }}>
                  <DecisionForm
                    applicationId={application.id}
                    view={current.key}
                    name={application.name}
                    initialOutcome={outcomeFor(application.status)}
                    initialComment=""
                    plagiarismStatus={application.plagiarismStatus}
                    plagiarismNotes={application.plagiarismNotes ?? ""}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
