/**
 * Payment/receipt integration regression checks with real local PostgreSQL.
 * Gateway ACKs and outgoing mail are intercepted in process. No real payment
 * or email can be sent. Requires a migrated, disposable *_paytest database.
 *
 * DATABASE_URL=postgresql://.../invent_paytest npx tsx scripts/verify-payment-confirmation.ts
 */
import assert from "node:assert/strict";
import http from "node:http";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { SESv2Client, type SendEmailCommand } from "@aws-sdk/client-sesv2";
import { PrismaClient, type ConferenceApplication } from "@prisma/client";

const dbUrl = new URL(process.env.DATABASE_URL || "postgresql://missing");
assert(["127.0.0.1", "localhost"].includes(dbUrl.hostname), "Database must be local");
assert(dbUrl.pathname.endsWith("_paytest"), "Database must be disposable (*_paytest)");
assert(!process.env.SMTP_HOST, "SMTP must be disabled for this test");
process.env.AWS_ACCESS_KEY_ID = "invalid-local-test";
process.env.AWS_SECRET_ACCESS_KEY = "invalid-local-test";
process.env.AWS_EC2_METADATA_DISABLED = "true";
process.env.SITE_URL = "https://iitbinvent.com";
process.env.ONLINEPAY_APP_ID = "99999";

type CapturedEmail = { to: string[]; subject: string; html: string; text: string };
const mail: CapturedEmail[] = [];
let failNextDelivery = false;
const originalSend = SESv2Client.prototype.send;
// Patch before importing any application email code; real SES is unreachable.
SESv2Client.prototype.send = (async (command: SendEmailCommand) => {
  const to = command.input.Destination?.ToAddresses ?? [];
  assert(to.length > 0 && to.every(address => address.endsWith("@example.invalid")));
  if (failNextDelivery) {
    failNextDelivery = false;
    throw new Error("Injected local mail failure");
  }
  const content = command.input.Content?.Simple;
  mail.push({
    to,
    subject: content?.Subject?.Data ?? "",
    html: content?.Body?.Html?.Data ?? "",
    text: content?.Body?.Text?.Data ?? "",
  });
  return { MessageId: `captured-${mail.length}` };
}) as typeof SESv2Client.prototype.send;

const known = new Set<string>();
const gateway = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  assert.equal(url.pathname, "/OnlinePayAckServlet");
  res.end(known.has(url.searchParams.get("transId") || "") ? "OK" : "FAIL");
});
const prisma = new PrismaClient();
const run = randomBytes(5).toString("hex");
let checks = 0;
function pass(label: string) { checks++; console.log(`PASS ${label}`); }

async function main() {
  await new Promise<void>(resolve => gateway.listen(0, "127.0.0.1", resolve));
  const address = gateway.address();
  assert(address && typeof address !== "string");
  process.env.ONLINEPAY_GATEWAY_URL = `http://127.0.0.1:${address.port}/`;
  const { recordGatewayNotice, resendPaymentReceipt, reacknowledgePayment } = await import("../lib/conference-payment");
  const edition = await prisma.edition.upsert({
    where: { year: 2027 }, update: { isCurrent: true },
    create: {
      year: 2027, slug: "2027", name: "INV.ENT 2027", isCurrent: true,
      startsAt: new Date("2027-01-30T03:30:00Z"), endsAt: new Date("2027-01-31T12:30:00Z"),
      venueName: "DSSE Building", venueAddress: "IIT Bombay", status: "ANNOUNCED",
    },
  });
  let sequence = 0;
  async function applicant(options: { user?: boolean; saved?: boolean; choices?: string[]; gala?: boolean } = {}) {
    const id = `${run}-${++sequence}`;
    const email = `receipt-${id}@example.invalid`;
    const name = `Dr. Asha & Iyer <${sequence}>`;
    const user = options.user === false ? null : await prisma.user.create({ data: { email, name } });
    return prisma.conferenceApplication.create({ data: {
      editionId: edition.id, userId: user?.id, email, name, phone: "9999999999", institution: "Test Institute",
      professionalCategory: "STUDENT", participationCategory: "ATTENDEE", status: "ATTENDEE",
      paymentStatus: "UNPAID", paymentAmountPaise: 500_000,
      paymentToken: randomBytes(24).toString("hex"), abstractViewToken: randomBytes(24).toString("hex"),
      payerId: `PAY-${id}`, plansSavedAt: options.saved === false ? null : new Date(),
      workshopChoices: options.choices ?? [], galaDinner: options.gala ?? false,
    } });
  }
  function notice(app: ConferenceApplication, transId: string, extra: Record<string, string> = {}) {
    return new URLSearchParams({ requestType: "I", userId: app.payerId!, reqId: `req-${transId}`,
      totalAmt: "5900", refNo: `BANK-${transId}`, transId, status: "S",
      transDate: "09-12-2026", transTime: "12:00:00", ...extra }).toString();
  }
  async function pay(app: ConferenceApplication, tag: string, extra: Record<string, string> = {}) {
    const transId = `${tag}-${run}`;
    known.add(transId);
    await recordGatewayNotice(notice(app, transId, extra));
    return transId;
  }
  async function assertEmail(app: ConferenceApplication, transId: string, ticket: boolean) {
    const saved = await prisma.conferenceApplication.findUniqueOrThrow({ where: { id: app.id } });
    const payment = await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId } });
    assert.equal(saved.paymentStatus, "PAID");
    assert.match(saved.applicationNumber!, /^INV2027-\d+$/);
    assert(payment.receiptMailedAt);
    const messages = mail.filter(item => item.to.includes(app.email));
    assert.equal(messages.length, 1, "Exactly one combined receipt");
    const message = messages[0]!;
    assert.equal(message.subject, "Participation Confirmed | IIT Bombay INV.ENT 2027");
    assert(message.text.includes(app.name));
    assert(message.html.includes(app.name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")));
    for (const value of [saved.applicationNumber!, app.payerId!, "₹5,900", transId, `BANK-${transId}`, "09-12-2026 12:00:00"]) {
      assert(message.html.includes(value), `HTML contains stored ${value}`);
      assert(message.text.includes(value), `Text contains stored ${value}`);
    }
    for (const path of ["/programme", "/accommodation", "/dashboard", `/conference/pay/${app.paymentToken}`]) {
      assert(message.html.includes(`href="https://iitbinvent.com${path}"`));
      assert(message.text.includes(`https://iitbinvent.com${path}`));
    }
    assert(message.html.includes('src="https://iitbinvent.com/assets/iitb-invent-email-powered-by.png"'));
    assert(!/SAMPLE|\{\{|\$\{|undefined|Not yet assigned|\[Participant|\[Name/i.test(message.html + message.text));
    const answer = (selected: boolean) => app.plansSavedAt ? selected ? "Yes" : "No" : "Not yet selected";
    for (const [label, selected] of [
      ["Paper Development Workshop", app.workshopChoices.includes("research-paper-development")],
      ["Teaching Workshop", app.workshopChoices.includes("teaching-entrepreneurship")],
      ["Gala Dinner & Networking", app.galaDinner],
    ] as const) assert(message.text.includes(`${label}: ${answer(selected)}`));
    const registration = app.userId ? await prisma.registration.findUnique({
      where: { userId_editionId: { userId: app.userId, editionId: app.editionId } },
    }) : null;
    if (ticket) {
      assert.equal(registration?.status, "CONFIRMED");
      assert(message.html.includes(registration!.ticketCode));
    } else assert(!message.text.includes("Ticket code:"));
    assert.equal(await prisma.auditLog.count({ where: { entityId: transId, action: ticket ? "email.ticket_receipt" : "email.payment_receipt" } }), 1);
    if (registration) assert.equal(await prisma.auditLog.count({ where: { entityId: registration.id, action: "email.registration_confirmed" } }), 0);
    return message;
  }

  const linked = await applicant({ choices: ["research-paper-development"], gala: true });
  const linkedId = await pay(linked, "LINKED");
  const linkedEmail = await assertEmail(linked, linkedId, true);
  pass("ticket path: actual stored name, INV2027 ID, preferences, amount, references, banner and links; one email");

  const guest = await applicant({ user: false, choices: ["teaching-entrepreneurship"] });
  const guestId = await pay(guest, "GUEST");
  const guestEmail = await assertEmail(guest, guestId, false);
  pass("no-ticket path: full participation confirmation with stored details and no invented ticket");

  const unsaved = await applicant({ user: false, saved: false });
  await assertEmail(unsaved, await pay(unsaved, "UNSAVED"), false);
  pass("unsaved activities say Not yet selected; saved unselected choices say No");

  const beforeRepeat = mail.length;
  await Promise.all(Array.from({ length: 8 }, (_, index) => recordGatewayNotice(notice(linked, linkedId,
    index % 2 ? { requestType: "R", reconDate: "10-12-2026", reconTime: "10:00:00" } : {}))));
  assert.equal(mail.length, beforeRepeat);
  pass("repeat immediate/reconciliation callbacks do not duplicate an existing receipt");

  const racing = await applicant();
  const raceId = `RACE-${run}`;
  known.add(raceId);
  const beforeRace = mail.length;
  await Promise.all([
    recordGatewayNotice(notice(racing, raceId)),
    recordGatewayNotice(notice(racing, raceId, { requestType: "R", reconDate: "10-12-2026", reconTime: "10:00:00" })),
  ]);
  assert.equal(mail.length, beforeRace + 1);
  await assertEmail(racing, raceId, true);
  pass("first I/R callbacks racing: one confirmed ticket and one combined receipt");

  const underpaid = await applicant();
  const beforeUnderpaid = mail.length;
  const underId = await pay(underpaid, "UNDER", { totalAmt: "4000" });
  const underRow = await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: underId } });
  assert(underRow.verified);
  assert.equal(underRow.receiptMailedAt, null);
  assert.equal((await prisma.conferenceApplication.findUniqueOrThrow({ where: { id: underpaid.id } })).paymentStatus, "UNPAID");
  assert.equal(mail.length, beforeUnderpaid);
  assert.equal((await resendPaymentReceipt(underId)).ok, false);
  await pay(underpaid, "SUFFICIENT");
  const afterFullPayment = mail.length;
  await recordGatewayNotice(notice(underpaid, underId, { totalAmt: "4000", requestType: "R" }));
  assert.equal(mail.length, afterFullPayment);
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: underId } })).receiptMailedAt, null);
  pass("underpayment never claims/sends, including admin resend and retry after a different full payment");

  const unverified = await applicant();
  const forgedId = `FORGED-${run}`;
  const beforeForged = mail.length;
  await recordGatewayNotice(notice(unverified, forgedId));
  assert.equal(mail.length, beforeForged);
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: forgedId } })).receiptMailedAt, null);
  known.add(forgedId);
  assert((await reacknowledgePayment(forgedId)).verified);
  await assertEmail(unverified, forgedId, true);
  pass("unconfirmed ACK sends nothing; a later verified re-check settles and sends once");

  const failed = await applicant();
  const beforeFailed = mail.length;
  const failedId = await pay(failed, "FAILED", { status: "F" });
  assert.equal(mail.length, beforeFailed);
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: failedId } })).verified, false);
  pass("failed gateway payment sends no confirmation");

  const reconciliation = await applicant({ user: false });
  const reconId = await pay(reconciliation, "RECON", { requestType: "R", reconDate: "10-12-2026", reconTime: "10:00:00" });
  const reconRow = await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: reconId } });
  assert(reconRow.verified && reconRow.receiptMailedAt);
  assert(mail.at(-1)!.text.includes("10-12-2026 10:00:00"));
  pass("reconciliation-only payment allocates INV2027 ID and sends the populated no-ticket email");

  const retry = await applicant();
  failNextDelivery = true;
  const retryId = await pay(retry, "RETRY");
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: retryId } })).receiptMailedAt, null);
  await recordGatewayNotice(notice(retry, retryId));
  await assertEmail(retry, retryId, true);
  pass("transport failure releases the claim and a repeat callback delivers once");

  // A ticket read failure occurs after the receipt claim, before transport.
  const ticketFailure = await applicant();
  const shared = (await import("../lib/db")).prisma;
  const originalLookup = shared.registration.findUnique;
  shared.registration.findUnique = (() => { throw new Error("Injected ticket lookup failure"); }) as typeof originalLookup;
  const ticketFailureId = `TICKETFAIL-${run}`;
  known.add(ticketFailureId);
  try { await assert.rejects(recordGatewayNotice(notice(ticketFailure, ticketFailureId)), /Injected ticket lookup failure/); }
  finally { shared.registration.findUnique = originalLookup; }
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: ticketFailureId } })).receiptMailedAt, null);
  await recordGatewayNotice(notice(ticketFailure, ticketFailureId));
  await assertEmail(ticketFailure, ticketFailureId, true);
  pass("ticket preparation exception releases claim; retry repairs ticket before sending");

  const beforeD = mail.length;
  await recordGatewayNotice(notice(linked, linkedId, { requestType: "D", totalAmt: "-5900" }));
  assert.equal(mail.length, beforeD);
  pass("D notice records acknowledgement without another email");

  const orphanId = `ORPHAN-${run}`;
  known.add(orphanId);
  await recordGatewayNotice(notice(linked, orphanId, { userId: "UNKNOWN-PAYER", reqId: "unknown" }));
  assert.equal((await prisma.gatewayPayment.findUniqueOrThrow({ where: { transId: orphanId } })).receiptMailedAt, null);
  assert.equal(mail.length, beforeD);
  pass("verified unmatched payment consumes no receipt claim");

  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/confirmation-ticket.html", linkedEmail.html);
  await writeFile("test-results/confirmation-no-ticket.html", guestEmail.html);
  await shared.$disconnect();
  console.log(`\nAll ${checks} payment confirmation checks passed. ${mail.length} messages captured locally; zero delivered.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  SESv2Client.prototype.send = originalSend;
  gateway.close();
  await prisma.$disconnect();
});
