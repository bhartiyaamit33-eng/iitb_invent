import { existsSync } from "node:fs";
import path from "node:path";

/** Shown wherever a visitor would otherwise start a new conference registration. */
export const REGISTRATION_PAUSED_MESSAGE =
  "New conference registration is paused while the site is being migrated. If you already registered, log in to manage your registration and payment.";

export const REGISTRATION_OPEN_NOTE =
  "The call for papers is closed. General attendee registration is open: anyone can register and pay.";

/**
 * Reversible pause. Create the flag file and restart is not required: each
 * request checks the file. Resume by deleting the file.
 *
 * Default path is conference-registration.paused in the process working
 * directory. CONFERENCE_REGISTRATION_PAUSE_FILE overrides that path.
 * CONFERENCE_REGISTRATION_PAUSED=1 also pauses, for a process that cannot
 * see the flag file.
 */
export function isConferenceRegistrationPaused(): boolean {
  const env = (process.env.CONFERENCE_REGISTRATION_PAUSED ?? "").trim().toLowerCase();
  if (env === "1" || env === "true" || env === "yes") return true;

  const flag =
    process.env.CONFERENCE_REGISTRATION_PAUSE_FILE?.trim() ||
    path.join(process.cwd(), "conference-registration.paused");
  try {
    return existsSync(flag);
  } catch {
    return false;
  }
}

export function registrationStatusNote(): string {
  return isConferenceRegistrationPaused()
    ? REGISTRATION_PAUSED_MESSAGE
    : REGISTRATION_OPEN_NOTE;
}
