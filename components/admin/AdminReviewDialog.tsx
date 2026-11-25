"use client";

import { useState, type FormEvent } from "react";
import { useFormStatus } from "react-dom";
import type { ReviewDecision, ReviewRecommendation, ReviewAssignmentStatus } from "@prisma/client";
import { Badge } from "@/components/admin/ui";
import type { Tone } from "@/lib/admin/format";
import {
  REVIEW_FORM_CHOICES,
  isReviewChoice,
  isReviewRecommendation,
  savedReviewChoiceLabel,
} from "@/lib/review-flow";
import { saveAdminReviewAction } from "@/app/(admin)/admin/applications/actions";

export type AdminReviewSnapshot = {
  reviewerId: string;
  reviewerName: string;
  status: ReviewAssignmentStatus;
  decision: ReviewDecision | null;
  recommendation: ReviewRecommendation | null;
  publicComments: string | null;
  confidentialComments: string | null;
};

function choiceValue(review: Pick<AdminReviewSnapshot, "decision" | "recommendation">): string {
  if (review.decision === "NOT_MY_EXPERTISE") return "NOT_MY_EXPERTISE";
  return review.recommendation ?? review.decision ?? "";
}

function choiceTone(review: Pick<AdminReviewSnapshot, "decision" | "recommendation">): Tone {
  const choice = choiceValue(review);
  if (choice === "STRONG_ACCEPT" || choice === "ACCEPT" || choice === "SHORTLIST_PAPER" || choice === "SHORTLIST_POSTER") {
    return "good";
  }
  if (choice === "REJECT" || choice === "WEAK_REJECT" || choice === "NOT_SELECTED") return "bad";
  if (choice === "BORDERLINE" || choice === "WEAK_ACCEPT") return "warn";
  return "neutral";
}

function preview(text: string | null): string | null {
  if (!text) return null;
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return null;
  return flat.length <= 140 ? flat : `${flat.slice(0, 137)}…`;
}

function SaveReviewButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="adm-btn is-primary" disabled={pending} data-testid="admin-review-save">
      {pending ? "Saving…" : "Save review"}
    </button>
  );
}

/** Write or edit the signed-in organiser's review without leaving the applications list. */
export function AdminReviewDialog({
  applicationId,
  name,
  paperTitle,
  abstractHref,
  returnTo,
  own,
  others,
}: {
  applicationId: string;
  name: string;
  paperTitle: string | null;
  abstractHref: string | null;
  returnTo: string;
  own: AdminReviewSnapshot | null;
  others: AdminReviewSnapshot[];
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savedChoice = own && (own.recommendation || own.decision) ? savedReviewChoiceLabel(own) : null;
  const note = preview(own?.publicComments ?? null);
  const buttonLabel = own?.status === "COMPLETED" ? "Edit review" : own ? "Continue review" : "Add review";
  const currentChoice = own ? choiceValue(own) : "";
  const choices =
    own && currentChoice && !REVIEW_FORM_CHOICES.some((choice) => choice.value === currentChoice)
      ? [{ value: currentChoice, label: savedReviewChoiceLabel(own) }, ...REVIEW_FORM_CHOICES]
      : REVIEW_FORM_CHOICES;

  function close() {
    if (submitting) return;
    setOpen(false);
    setError(null);
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const choice = String(data.get("choice") ?? "");
    const comments = String(data.get("publicComments") ?? "").trim();
    if (!isReviewChoice(choice)) {
      event.preventDefault();
      setError("Choose a recommendation.");
      return;
    }
    if (isReviewRecommendation(choice) && !comments) {
      event.preventDefault();
      setError("Write comments for the authors. Not my expertise does not need them.");
      return;
    }
    setError(null);
    setSubmitting(true);
  }

  return (
    <div>
      {others.map((review) => {
        const comment = preview(review.publicComments);
        return (
          <div key={review.reviewerId} style={{ marginBottom: 8 }}>
            <span className="adm-sub" style={{ marginTop: 0 }}>
              {review.reviewerName}
            </span>
            {review.status === "COMPLETED" && (review.recommendation || review.decision) ? (
              <Badge tone={choiceTone(review)}>{savedReviewChoiceLabel(review)}</Badge>
            ) : (
              <span className="adm-sub">Not submitted</span>
            )}
            {comment ? (
              <span className="adm-sub" title={review.publicComments ?? undefined}>
                {comment}
              </span>
            ) : null}
          </div>
        );
      })}

      {savedChoice ? (
        <>
          {others.length > 0 ? (
            <span className="adm-sub" style={{ marginTop: 0 }}>
              You
            </span>
          ) : null}
          <Badge tone={own ? choiceTone(own) : "neutral"}>{savedChoice}</Badge>
        </>
      ) : null}
      {note ? (
        <span className="adm-sub" title={own?.publicComments ?? undefined}>
          {note}
        </span>
      ) : null}
      <div style={{ marginTop: savedChoice || others.length > 0 ? 8 : 0 }}>
        <button
          type="button"
          className={`adm-btn is-small${own?.status === "COMPLETED" ? " is-quiet" : ""}`}
          style={own?.status === "COMPLETED" ? { paddingLeft: 0 } : undefined}
          onClick={() => {
            setError(null);
            setSubmitting(false);
            setOpen(true);
          }}
          data-testid={`admin-review-${applicationId}`}
        >
          {buttonLabel}
        </button>
      </div>

      {open ? (
        <div className="adm-dialog-backdrop" role="presentation" onClick={close}>
          <form
            action={saveAdminReviewAction}
            onSubmit={validate}
            className="adm-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`admin-review-title-${applicationId}`}
            data-testid="admin-review-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={`admin-review-title-${applicationId}`}>Admin review for {name}</h2>
            {paperTitle ? (
              <p className="adm-desc" style={{ marginTop: 6 }}>
                {paperTitle}
              </p>
            ) : null}
            <input type="hidden" name="applicationId" value={applicationId} />
            <input type="hidden" name="returnTo" value={returnTo} />
            {abstractHref ? (
              <p style={{ marginTop: 12 }}>
                <a className="adm-link" href={abstractHref} target="_blank" rel="noreferrer">
                  Open abstract PDF
                </a>
              </p>
            ) : (
              <p className="adm-hint" style={{ marginTop: 12 }}>
                No abstract PDF uploaded.
              </p>
            )}
            <label className="adm-field" style={{ marginTop: 14 }}>
              <span className="adm-label">Recommendation</span>
              <select
                name="choice"
                defaultValue={currentChoice}
                className="adm-select"
                aria-label={`Recommendation for ${name}`}
                data-testid={`admin-review-choice-${applicationId}`}
              >
                <option value="">Choose…</option>
                {choices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="adm-field" style={{ marginTop: 12 }}>
              <span className="adm-label">Comments for the authors</span>
              <textarea
                name="publicComments"
                rows={5}
                defaultValue={own?.publicComments ?? ""}
                className="adm-textarea"
                placeholder="Strengths, weaknesses, and what the authors should change"
              />
            </label>
            <label className="adm-field" style={{ marginTop: 12 }}>
              <span className="adm-label">Confidential comments</span>
              <textarea
                name="confidentialComments"
                rows={3}
                defaultValue={own?.confidentialComments ?? ""}
                className="adm-textarea"
                placeholder="Only organisers see these"
              />
            </label>
            <p className="adm-hint" style={{ marginTop: 10 }}>
              Strong accept and Accept put this submission on the reviewer shortlist. Saving does not email {name} or
              change their status.
            </p>
            {error ? (
              <p className="adm-notice is-bad" style={{ margin: "12px 0 0" }} role="alert">
                {error}
              </p>
            ) : null}
            <div className="adm-dialog-foot">
              <button type="button" className="adm-btn" onClick={close} disabled={submitting}>
                Cancel
              </button>
              <SaveReviewButton />
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
