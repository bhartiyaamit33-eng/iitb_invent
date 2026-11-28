"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import type { PlagiarismStatus } from "@prisma/client";
import { decideApplicationAction } from "@/app/(admin)/admin/decisions/actions";
import {
  isOrganiserOutcome,
  participantDecisionMessage,
  type OrganiserOutcome,
} from "@/lib/conference";
import { PLAGIARISM_LABELS } from "@/lib/review-flow";

const OUTCOMES: { value: OrganiserOutcome; label: string }[] = [
  { value: "PAPER", label: "Selected for a paper" },
  { value: "POSTER", label: "Selected for a poster" },
  { value: "NOT_SELECTED", label: "Not selected" },
];

function SubmitButton({
  blocked,
  sendEmail,
  label,
}: {
  blocked: boolean;
  sendEmail: boolean;
  label: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className="adm-btn is-primary"
      disabled={pending || blocked}
      data-testid="decision-submit"
    >
      {pending ? "Saving…" : sendEmail ? `Save and email ${label}` : "Save on their dashboard"}
    </button>
  );
}

/** Turnitin, the organiser's comment, and the exact message the participant will receive. */
export function DecisionForm({
  applicationId,
  view,
  name,
  initialOutcome,
  initialComment,
  plagiarismStatus,
  plagiarismNotes,
}: {
  applicationId: string;
  view: string;
  name: string;
  initialOutcome: OrganiserOutcome | "";
  initialComment: string;
  plagiarismStatus: PlagiarismStatus;
  plagiarismNotes: string;
}) {
  const [outcome, setOutcome] = useState(initialOutcome);
  const [comment, setComment] = useState(initialComment);
  const [turnitin, setTurnitin] = useState<PlagiarismStatus>(plagiarismStatus);
  const [sendEmail, setSendEmail] = useState(true);

  const chosen = isOrganiserOutcome(outcome) ? outcome : null;
  const selecting = chosen === "PAPER" || chosen === "POSTER";
  const blocked = !chosen || (selecting && turnitin === "NOT_CHECKED");
  const message = chosen ? participantDecisionMessage(chosen, comment) : "";

  return (
    <form action={decideApplicationAction} className="adm-form" data-testid="decision-form">
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="view" value={view} />
      <div className="adm-form is-2">
        <label className="adm-field">
          <span className="adm-label">Your decision</span>
          <select
            name="outcome"
            required
            value={outcome}
            onChange={(event) => setOutcome(event.target.value as OrganiserOutcome | "")}
            className="adm-select"
            data-testid="decision-outcome"
          >
            <option value="" disabled>
              Choose paper, poster, or not selected
            </option>
            {OUTCOMES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="adm-field">
          <span className="adm-label">Turnitin</span>
          <select
            name="plagiarismStatus"
            value={turnitin}
            onChange={(event) => setTurnitin(event.target.value as PlagiarismStatus)}
            className="adm-select"
            data-testid="decision-turnitin"
          >
            {Object.entries(PLAGIARISM_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="adm-field">
        <span className="adm-label">Turnitin notes</span>
        <textarea
          name="plagiarismNotes"
          rows={2}
          defaultValue={plagiarismNotes}
          className="adm-textarea"
          placeholder="Similarity score, report link, or anything else you checked."
        />
      </label>
      <label className="adm-field">
        <span className="adm-label">
          {chosen === "NOT_SELECTED" ? "Reason the participant will receive" : "Your comment to the participant"}
        </span>
        <textarea
          name="adminComment"
          rows={4}
          required={chosen === "NOT_SELECTED"}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className="adm-textarea"
          placeholder={
            chosen === "NOT_SELECTED"
              ? "Say why they were not selected. This is included in the email."
              : "Optional note added after the selection message."
          }
          data-testid="decision-comment"
        />
      </label>
      {message ? (
        <div>
          <span className="adm-label">Message {name} will receive</span>
          <p className="adm-notice" style={{ marginTop: 6, whiteSpace: "pre-wrap" }} data-testid="decision-preview">
            {message}
          </p>
        </div>
      ) : null}
      {selecting && turnitin === "NOT_CHECKED" ? (
        <p className="adm-hint" data-testid="decision-turnitin-block">
          Record the Turnitin result before selecting a paper or a poster.
        </p>
      ) : null}
      {selecting && turnitin === "FLAGGED" ? (
        <p className="adm-hint">Turnitin was flagged. Selecting anyway asks {name} to pay.</p>
      ) : null}
      <div className="adm-form-foot">
        <SubmitButton blocked={blocked} sendEmail={sendEmail} label={name} />
        <label className="adm-check">
          <input
            type="checkbox"
            name="sendEmail"
            checked={sendEmail}
            onChange={(event) => setSendEmail(event.target.checked)}
            data-testid="decision-send-email"
          />
          Email {name} now
        </label>
      </div>
    </form>
  );
}
