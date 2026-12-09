import type {
  ApplicationPaymentStatus,
  ApplicationStatus,
  ParticipationCategory,
  PhdYear,
  PostdocSeeking,
  ProfessionalCategory,
} from "@prisma/client";

export type {
  ApplicationPaymentStatus,
  ApplicationStatus,
  ParticipationCategory,
  PhdYear,
  PostdocSeeking,
  ProfessionalCategory,
};

export const MAX_ABSTRACT_BYTES = 10 * 1024 * 1024;

export const PROFESSIONAL_OPTIONS: {
  value: ProfessionalCategory;
  label: string;
}[] = [
  { value: "STUDENT", label: "UG / PG Student" },
  { value: "PHD_SCHOLAR", label: "PhD Scholar" },
  { value: "POSTDOC", label: "Post-doctoral Researcher" },
  { value: "PROFESSOR", label: "Professor" },
  { value: "INDUSTRY", label: "Industry Researcher/Professional" },
  { value: "OTHER", label: "Other" },
];

export const PHD_YEAR_OPTIONS: { value: PhdYear; label: string }[] = [
  { value: "YEARS_1_3", label: "1-3" },
  { value: "YEARS_4_5", label: "4-5" },
  { value: "YEAR_6_PLUS", label: "6th year or above" },
  { value: "THESIS_SUBMITTED", label: "Thesis submitted" },
];

export const POSTDOC_OPTIONS: { value: PostdocSeeking; label: string }[] = [
  { value: "YES", label: "Yes" },
  { value: "NO", label: "No" },
  { value: "MAYBE", label: "Maybe" },
];

export const PARTICIPATION_OPTIONS: {
  value: ParticipationCategory;
  label: string;
  hint?: string;
}[] = [
  { value: "PAPER_ONLY", label: "Paper Presentation Only" },
  {
    value: "PAPER_OR_POSTER",
    label: "Paper or Poster Presentations",
    hint: "Priority given to paper; if the paper is not shortlisted, you will be considered for poster.",
  },
  { value: "POSTER_ONLY", label: "Poster Presentation only" },
  { value: "ATTENDEE", label: "Attendee" },
  { value: "OTHER", label: "Other" },
];

export const APPLICATION_STATUS_OPTIONS: {
  value: ApplicationStatus;
  label: string;
}[] = [
  { value: "RECEIVED", label: "Received" },
  { value: "SHORTLISTED_PAPER", label: "Shortlisted: paper" },
  { value: "SHORTLISTED_POSTER", label: "Shortlisted: poster" },
  { value: "ATTENDEE", label: "Attendee" },
  { value: "WAITLISTED", label: "Waitlisted" },
  { value: "REJECTED", label: "Not selected" },
  { value: "WITHDRAWN", label: "Withdrawn" },
];

export const PAYMENT_STATUS_OPTIONS: {
  value: ApplicationPaymentStatus;
  label: string;
}[] = [
  { value: "NOT_REQUIRED", label: "Not required" },
  { value: "UNPAID", label: "Unpaid" },
  { value: "REPORTED", label: "Reported: confirm" },
  { value: "PAID", label: "Paid" },
  { value: "WAIVED", label: "Waived" },
];

/**
 * GST-exclusive base amounts (the subtotal); the professional category determines
 * the band. GST_PERCENT is added on top when the fee is charged (see withGstPaise).
 */
export const CONFERENCE_FEE_PAISE = {
  student: 500_000,
  faculty: 1_000_000,
  industry: 2_000_000,
} as const;

export type ConferenceFeeBand = keyof typeof CONFERENCE_FEE_PAISE;

/** GST charged on the registration fee, in percent. */
export const GST_PERCENT = 18;

export function gstPaise(feePaise: number): number {
  return Math.round((feePaise * GST_PERCENT) / 100);
}

/** What the participant pays: the registration fee plus GST. */
export function withGstPaise(feePaise: number): number {
  return feePaise + gstPaise(feePaise);
}

export function feeBandForProfessional(
  category: ProfessionalCategory,
): ConferenceFeeBand {
  switch (category) {
    case "STUDENT":
    case "PHD_SCHOLAR":
    case "POSTDOC":
      return "student";
    case "PROFESSOR":
    case "OTHER":
      return "faculty";
    case "INDUSTRY":
      return "industry";
  }
}

export function conferenceFeePaiseFor(
  category: ProfessionalCategory,
): number {
  return CONFERENCE_FEE_PAISE[feeBandForProfessional(category)];
}

export function feeBandLabel(band: ConferenceFeeBand): string {
  switch (band) {
    case "student":
      return "Students";
    case "faculty":
      return "Faculty";
    case "industry":
      return "Corporate and others";
  }
}

/** What organisers should charge unless already paid/waived at a recorded amount. */
export function reviewFeePaise(app: {
  professionalCategory: ProfessionalCategory;
  paymentAmountPaise: number;
  paymentStatus: ApplicationPaymentStatus;
}): number {
  if (app.paymentStatus === "PAID" || app.paymentStatus === "WAIVED") {
    return app.paymentAmountPaise;
  }
  return conferenceFeePaiseFor(app.professionalCategory);
}

export function professionalLabel(
  value: ProfessionalCategory,
  other?: string | null,
): string {
  if (value === "OTHER") {
    return other?.trim() ? `Other: ${other.trim()}` : "Other";
  }
  return PROFESSIONAL_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function phdYearLabel(value: PhdYear | null | undefined): string {
  if (!value) return "Not provided";
  return PHD_YEAR_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function postdocLabel(value: PostdocSeeking | null | undefined): string {
  if (!value) return "Not provided";
  return POSTDOC_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function participationLabel(
  value: ParticipationCategory,
  other?: string | null,
): string {
  if (value === "OTHER") {
    return other?.trim() ? `Other: ${other.trim()}` : "Other";
  }
  return PARTICIPATION_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function applicationStatusLabel(value: ApplicationStatus): string {
  return APPLICATION_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/** Everyone except attendee-only registrants sends abstract details. */
export function needsAbstract(cat: ParticipationCategory): boolean {
  return cat !== "ATTENDEE";
}

/**
 * Attendee-only registrants owe the fee as soon as they register, and are
 * emailed a proforma invoice. Everyone else pays once organisers shortlist them.
 */
export function payableAtRegistration(cat: ParticipationCategory): boolean {
  return cat === "ATTENDEE";
}

/**
 * Paper, poster, workshop and other presenter submissions.
 * General attendee registration stays open when this is false: anyone can
 * register and pay the category fee immediately.
 */
export const CFP_SUBMISSIONS_OPEN = false;

export const CFP_CLOSED_MESSAGE =
  "The call for papers is closed. You can still register as a general attendee and pay the registration fee.";

const PROFESSIONAL = new Set<ProfessionalCategory>(
  PROFESSIONAL_OPTIONS.map((o) => o.value),
);
const PHD_YEAR = new Set<PhdYear>(PHD_YEAR_OPTIONS.map((o) => o.value));
const POSTDOC = new Set<PostdocSeeking>(POSTDOC_OPTIONS.map((o) => o.value));
const PARTICIPATION = new Set<ParticipationCategory>(
  PARTICIPATION_OPTIONS.map((o) => o.value),
);
const APP_STATUS = new Set<ApplicationStatus>(
  APPLICATION_STATUS_OPTIONS.map((o) => o.value),
);

export function parseProfessional(
  raw: string,
): ProfessionalCategory | null {
  return PROFESSIONAL.has(raw as ProfessionalCategory)
    ? (raw as ProfessionalCategory)
    : null;
}

export function parsePhdYear(raw: string): PhdYear | null {
  if (!raw) return null;
  return PHD_YEAR.has(raw as PhdYear) ? (raw as PhdYear) : null;
}

export function parsePostdoc(raw: string): PostdocSeeking | null {
  if (!raw) return null;
  return POSTDOC.has(raw as PostdocSeeking) ? (raw as PostdocSeeking) : null;
}

export function parseParticipation(
  raw: string,
): ParticipationCategory | null {
  return PARTICIPATION.has(raw as ParticipationCategory)
    ? (raw as ParticipationCategory)
    : null;
}

export function parseApplicationStatus(
  raw: string,
): ApplicationStatus | null {
  return APP_STATUS.has(raw as ApplicationStatus)
    ? (raw as ApplicationStatus)
    : null;
}

const APP_PAYMENT = new Set<ApplicationPaymentStatus>(
  PAYMENT_STATUS_OPTIONS.map((o) => o.value),
);

export function parsePaymentStatus(
  raw: string,
): ApplicationPaymentStatus | null {
  return APP_PAYMENT.has(raw as ApplicationPaymentStatus)
    ? (raw as ApplicationPaymentStatus)
    : null;
}

export function paymentStatusLabel(
  value: ApplicationPaymentStatus,
): string {
  return PAYMENT_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/** PhD year only applies to current PhD scholars. */
export function needsPhdYear(cat: ProfessionalCategory): boolean {
  return cat === "PHD_SCHOLAR";
}

/** Selected to attend / present — they owe the registration fee. */
export function statusRequiresPayment(status: ApplicationStatus): boolean {
  return (
    status === "SHORTLISTED_PAPER" ||
    status === "SHORTLISTED_POSTER" ||
    status === "ATTENDEE"
  );
}

/** "₹5,900", or "₹11.80" when there are paise. */
export function formatInrFromPaise(paise: number): string {
  const digits = paise % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(paise / 100);
}

/** The organiser's final call on a paper or poster submission. */
export type OrganiserOutcome = "PAPER" | "POSTER" | "NOT_SELECTED";

export function organiserOutcomeStatus(outcome: OrganiserOutcome): ApplicationStatus {
  if (outcome === "PAPER") return "SHORTLISTED_PAPER";
  if (outcome === "POSTER") return "SHORTLISTED_POSTER";
  return "REJECTED";
}

export function isOrganiserOutcome(value: string): value is OrganiserOutcome {
  return value === "PAPER" || value === "POSTER" || value === "NOT_SELECTED";
}

/** Public travel page named in the decision letters. */
export const TRAVEL_PAGE_URL = "https://iitbinvent.com/travel";

export type DecisionLetterKind = "SHORTLISTED_PAPER" | "SHORTLISTED_POSTER" | "REJECTED";

export type DecisionLetter = {
  subject: string;
  title: string;
  preheader: string;
  paragraphs: string[];
  stepsIntro: string;
  steps: string[];
  schedule: string[];
  /** The rule that a place exists only after a successful payment. */
  confirmation: string;
  certificates: string;
};

/** Copy shared by the organiser preview, dashboard notice and decision email. */
export function decisionLetter(kind: DecisionLetterKind): DecisionLetter {
  const format = kind === "SHORTLISTED_PAPER" ? "paper" : kind === "SHORTLISTED_POSTER" ? "poster" : null;
  const title = format ? `Your submission has been selected for a ${format} presentation` : "IIT Bombay INV.ENT";
  const greeting = "Greetings from the Desai Sethi School of Entrepreneurship, IIT Bombay.";
  return {
    subject: format
      ? `IIT Bombay INV.ENT 2027 · ${format === "paper" ? "Paper" : "Poster"} presentation selection & registration details`
      : "Invitation to attend IIT Bombay INV.ENT 2027 · RSVP & registration",
    title,
    preheader: "30–31 January 2027 · IIT Bombay, Mumbai",
    paragraphs: format === "paper" ? [
      greeting,
      "Congratulations—your submission has been selected for a paper presentation at IIT Bombay INV.ENT on 30–31 January 2027. We appreciate the rigor and care reflected in your work and look forward to welcoming you to campus to hear your presentation.",
      "Beyond your presentation, the conference offers rich sessions, discussions, and ecosystem access across both days.",
    ] : format === "poster" ? [
      greeting,
      "Congratulations - your submission has been selected for a poster presentation at IIT Bombay INV.ENT on 30 January 2027. We value the effort and scholarship behind your work and look forward to welcoming you to campus to engage with your research.",
      "Alongside presenting your poster, there is much more lined up across the two days to make your visit even more rewarding.",
    ] : [
      greeting,
      "Thank you for submitting your work to IIT Bombay INV.ENT. We deeply appreciate the time, rigour, and thought you invested in your proposal. Owing to a high volume of submissions and limited presentation slots, we are unable to offer a paper or poster presentation this year, and we look forward to welcoming your future submissions.",
      "We would nevertheless be delighted to welcome you to IIT Bombay on 30–31 January 2027 as a conference attendee and hope you will join the scholarly exchange on campus.",
    ],
    stepsIntro: "Why attend INV.ENT IIT Bombay?",
    steps: [
      format ? "Focused workshops: Participate in dedicated workshops designed for researchers and educators. Workshop on research paper development and teaching entrepreneurship" : "Focused workshops: Participate in dedicated workshops designed for researchers and educators, including the Paper Development Workshop and Teaching Entrepreneurship in the Age of AI.",
      "Ecosystem & academic networking: Engage directly with faculty, researchers, incubators, investors, startups and venture leaders.",
      ...(format ? ["Venture & pitch exposure: Experience the IIT Bombay startup ecosystem firsthand and experience  live investment pitches.\n" + (format === "paper"
        ? "Gala Networking Dinner and poster evening (30 Jan): an evening with researchers, founders and investors"
        : "Gala Networking Dinner: Join the Gala Networking Dinner on 30 January, following the poster session.")] : ["Venture & pitch exposure: Experience the IIT Bombay startup ecosystem firsthand and witness live investment pitches.", "Gala Networking Dinner: Join us on 30 January for an evening of conversations and networking with researchers, founders, faculty members and investors, following the poster session."]),
      ...(format === "poster" ? ["Paper sessions, keynote and awards (31 Jan): a full day of research and ideas, ending with the valedictory session"] : []),
    ],
    schedule: [
      "30 January: Workshops and poster presentations, followed by the Gala Networking Dinner.",
      "31 January: Paper presentations and startup pitching, concluding with the keynote speaker, awards and valedictory session.",
    ],
    confirmation: format ? "Your RSVP is confirmed only upon successful payment, which gives you access to your selected sessions and workshops. Once completed, we will share the detailed agenda via email." : "Your RSVP is confirmed only upon successful payment, which gives you access to conference sessions, workshops and the Gala Networking Dinner. Please log in to your conference dashboard, review your profile, confirm your participation plans and proceed to payment.",
    certificates: "Participation certificates for attendees, presenters, and workshop participants will be presented at DSSE during the valedictory session.",
  };
}

/** Plain text of a decision letter, without an organiser's extra note. */
export function decisionLetterPlain(kind: DecisionLetterKind): string {
  const letter = decisionLetter(kind);
  return [
    ...letter.paragraphs,
    [letter.stepsIntro, ...letter.steps.map((step, index) => `${index + 1}. ${step}`)].join("\n"),
    ["Brief schedule", ...letter.schedule].join("\n"),
    letter.confirmation,
    letter.certificates,
  ].join("\n\n");
}

/** What the participant receives. An organiser note is added after the letter. */
export function participantDecisionMessage(outcome: OrganiserOutcome, comment: string): string {
  const base = defaultStatusEmailMessage(organiserOutcomeStatus(outcome));
  const extra = comment.trim();
  if (!extra) return base;
  return `${base}\n\n${extra}`;
}

export function defaultStatusEmailMessage(status: ApplicationStatus): string {
  switch (status) {
    case "SHORTLISTED_PAPER":
    case "SHORTLISTED_POSTER":
    case "REJECTED":
      return decisionLetterPlain(status);
    case "ATTENDEE":
      return "You are confirmed as an attendee at IITB INV.ENT 2027, an entrepreneurship research and practice conference conducted by the Desai Sethi School of Entrepreneurship, IIT Bombay.";
    case "WAITLISTED":
      return "Thank you for applying. You are on the waitlist for IITB INV.ENT 2027. We will write again if a place opens.";
    case "WITHDRAWN":
      return "Your conference application has been marked as withdrawn. Write to support@iitbinvent.com if this is unexpected.";
    default:
      return "We have updated the status of your application for IITB INV.ENT 2027 at IIT Bombay.";
  }
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export function isPdfBuffer(bytes: Buffer): boolean {
  return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
}
