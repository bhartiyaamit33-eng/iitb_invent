import { sendEmail } from "@/lib/email/ses";
import { prisma } from "@/lib/db";
import { siteOrigin } from "@/lib/ticket";
import {
  accountCreatedEmail,
  conferenceApplicationCopyEmail,
  conferenceOrganiserNotifyEmail,
  conferenceStatusUpdateEmail,
  connectionRequestEmail,
  magicLinkEmail,
  paymentReceiptEmail,
  presentationDecisionEmail,
  proformaInvoiceEmail,
  profileConfirmationEmail,
  registrationConfirmedEmail,
  type FeeLines,
  type PaymentReceiptDetails,
  type ParticipationConfirmationDetails,
  type PresentationDecision,
} from "@/emails/templates";

export async function sendAccountCreated(opts: {
  to: string;
  name: string;
  editionName?: string | null;
  dashboardUrl: string;
  applyUrl?: string;
  ticketCode?: string | null;
  eventDate?: string | null;
  userId?: string;
}) {
  const tpl = accountCreatedEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.account_created",
    actorId: opts.userId ?? null,
    entityType: "User",
    entityId: opts.userId ?? null,
  });
}

/** Account-created note after email signup or OAuth. Not an event place. */
export async function sendSignupThankYouForUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user?.email) {
    return { ok: false as const, error: "User has no email" };
  }

  const origin = siteOrigin();
  return sendAccountCreated({
    to: user.email,
    name: user.name?.trim() || "there",
    dashboardUrl: `${origin}/dashboard`,
    applyUrl: `${origin}/register`,
    userId: user.id,
  });
}

export async function sendRegistrationConfirmed(opts: {
  to: string;
  name: string;
  editionName: string;
  ticketCode: string;
  eventDate: string;
  userId?: string | null;
  registrationId?: string;
  /** Include the payment receipt; the email is then logged against the transaction. */
  payment?: PaymentReceiptDetails;
  participation?: ParticipationConfirmationDetails;
}) {
  const tpl = registrationConfirmedEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: opts.payment ? "email.ticket_receipt" : "email.registration_confirmed",
    actorId: opts.userId ?? null,
    entityType: opts.payment ? "GatewayPayment" : "Registration",
    entityId: opts.payment ? opts.payment.transId : (opts.registrationId ?? null),
  });
}

export async function sendProfileConfirmation(opts: {
  to: string;
  name: string;
  isFirstSave: boolean;
  userId?: string;
}) {
  const tpl = profileConfirmationEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: opts.isFirstSave
      ? "email.profile_created"
      : "email.profile_updated",
    actorId: opts.userId ?? null,
    entityType: "Profile",
    entityId: opts.userId ?? null,
  });
}

/** Stub Auth.js magic-link sender — wire as EmailProvider sendVerificationRequest. */
export async function sendMagicLink(opts: {
  to: string;
  url: string;
  name?: string;
}) {
  const tpl = magicLinkEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.magic_link",
    entityType: "Auth",
  });
}

export async function sendConnectionRequest(opts: {
  to: string;
  toName: string;
  fromName: string;
  fromEmail: string;
  fromPhone?: string | null;
  fromLinkedIn?: string | null;
  fromHeadline?: string | null;
  message: string;
  editionName: string;
  actorId?: string;
  requestId?: string;
}) {
  const tpl = connectionRequestEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.connection_request",
    actorId: opts.actorId ?? null,
    entityType: "ConnectionRequest",
    entityId: opts.requestId ?? null,
  });
}

export async function sendConferenceApplicationCopy(opts: {
  to: string;
  name: string;
  email: string;
  phone: string;
  institution: string;
  professional: string;
  phdYear: string;
  seekingPostdoc: string;
  participation: string;
  paperTitle: string;
  abstractFileName: string;
  eventName: string;
  userId?: string | null;
  applicationId?: string;
  isPaperOrPoster?: boolean;
  participationCategory?: string;
  applicationNumber?: string;
}) {
  const tpl = conferenceApplicationCopyEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.conference_application_copy",
    actorId: opts.userId ?? null,
    entityType: "ConferenceApplication",
    entityId: opts.applicationId ?? null,
  });
}

export async function sendConferenceOrganiserNotify(opts: {
  to: string;
  name: string;
  email: string;
  institution: string;
  participation: string;
  paperTitle: string;
  eventName: string;
  adminUrl: string;
  applicationId?: string;
}) {
  const tpl = conferenceOrganiserNotifyEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.conference_application_notify",
    entityType: "ConferenceApplication",
    entityId: opts.applicationId ?? null,
  });
}

export async function sendConferenceStatusUpdate(opts: {
  decision?: PresentationDecision;
  isPhdScholar?: boolean;
  settled?: boolean;
  to: string;
  name: string;
  statusLabel: string;
  message: string;
  includePayment: boolean;
  amountLabel: string;
  paymentUrl: string;
  dashboardUrl: string;
  eventName: string;
  userId?: string | null;
  applicationId?: string;
}) {
  const tpl = opts.decision
    ? presentationDecisionEmail({ ...opts, decision: opts.decision })
    : conferenceStatusUpdateEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.conference_status_update",
    actorId: opts.userId ?? null,
    entityType: "ConferenceApplication",
    entityId: opts.applicationId ?? null,
  });
}

export async function sendPaymentReceipt(opts: {
  to: string;
  name: string;
  payerId: string;
  amountLabel: string;
  fee?: FeeLines;
  transId: string;
  bankRef: string;
  paidOn: string;
  payUrl: string;
  userId?: string | null;
  participation?: ParticipationConfirmationDetails;
}) {
  const tpl = paymentReceiptEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: "email.payment_receipt",
    actorId: opts.userId ?? null,
    entityType: "GatewayPayment",
    entityId: opts.transId,
  });
}

/** Audit action for each proforma invoice that went out; the admin portal counts these. */
export const PROFORMA_EMAIL_ACTION = "email.proforma_invoice";

export async function sendProformaInvoiceEmail(opts: {
  decision?: PresentationDecision;
  isPhdScholar?: boolean;
  to: string;
  name: string;
  payerId: string;
  category: string;
  participation: string;
  fee: FeeLines;
  payUrl: string;
  message?: string;
  applicationNumber?: string;
  userId?: string | null;
  applicationId: string;
}) {
  const tpl = opts.decision
    ? presentationDecisionEmail({
        ...opts,
        decision: opts.decision,
        message: opts.message ?? "",
        invoice: opts,
      })
    : proformaInvoiceEmail(opts);
  return sendEmail({
    to: opts.to,
    subject: tpl.subject,
    html: tpl.html,
    text: tpl.text,
    action: PROFORMA_EMAIL_ACTION,
    actorId: opts.userId ?? null,
    entityType: "ConferenceApplication",
    entityId: opts.applicationId,
  });
}
