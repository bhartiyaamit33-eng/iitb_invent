import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/admin/audit";

const PREFIX = "password-setup:";
const RESET_PREFIX = "password-reset:";
const RESET_TTL_MS = 30 * 60 * 1000;
const RESET_COOLDOWN_MS = 2 * 60 * 1000;

function tokenEmail(identifier: string): string | null {
  if (identifier.startsWith(PREFIX)) return identifier.slice(PREFIX.length);
  if (identifier.startsWith(RESET_PREFIX)) return identifier.slice(RESET_PREFIX.length);
  return null;
}
/** Long enough to paste into email and still be unused a few weeks later. */
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

export function passwordSetupIdentifier(email: string): string {
  return `${PREFIX}${email.trim().toLowerCase()}`;
}

export async function createPasswordSetupToken(email: string): Promise<{
  token: string;
  expires: Date;
}> {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true, deletedAt: true },
  });
  if (!user || user.deletedAt) {
    throw new Error("No active account for that email.");
  }

  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + TTL_MS);
  const identifier = passwordSetupIdentifier(normalized);

  await prisma.verificationToken.deleteMany({ where: { identifier } });
  await prisma.verificationToken.create({
    data: { identifier, token: hashToken(token), expires },
  });

  return { token, expires };
}

/** Serialize reset issuance per address so concurrent requests cannot spam the mailbox. */
export async function createPasswordResetToken(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  const identifier = RESET_PREFIX + normalized;
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${identifier}))`;
    const existing = await tx.verificationToken.findFirst({ where: { identifier, expires: { gt: new Date(Date.now() + RESET_TTL_MS - RESET_COOLDOWN_MS) } } });
    if (existing) return null;
    const user = await tx.user.findUnique({ where: { email: normalized }, select: { deletedAt: true } });
    if (!user || user.deletedAt) return null;
    const token = randomBytes(32).toString("base64url");
    await tx.verificationToken.deleteMany({ where: { identifier } });
    await tx.verificationToken.create({ data: { identifier, token: hashToken(token), expires: new Date(Date.now() + RESET_TTL_MS) } });
    return token;
  });
}

type SetupAccount = { email: string; name: string };

async function accountForToken(token: string): Promise<SetupAccount | null> {
  if (!token || token.length < 32) return null;
  const row = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!row || tokenEmail(row.identifier) === null) return null;
  if (row.expires.getTime() < Date.now()) return null;

  const email = tokenEmail(row.identifier)!;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { email: true, name: true, deletedAt: true },
  });
  if (!user || user.deletedAt) return null;
  return { email: user.email, name: user.name };
}

export async function readPasswordSetupToken(token: string): Promise<SetupAccount | null> {
  return accountForToken(token);
}

export async function consumePasswordSetupToken(
  token: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: "invalid" | "short" }> {
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return { ok: false, error: "short" };
  }

  const row = token
    ? await prisma.verificationToken.findUnique({
        where: { token: hashToken(token) },
      })
    : null;
  if (!row || tokenEmail(row.identifier) === null || row.expires.getTime() < Date.now()) {
    return { ok: false, error: "invalid" };
  }

  const email = tokenEmail(row.identifier)!;
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, deletedAt: true },
  });
  if (!user || user.deletedAt) return { ok: false, error: "invalid" };

  const passwordHash = await bcrypt.hash(password, 12);
  const consumed = await prisma.$transaction(async tx => {
    // Serialize setup and reset consumption for the same account.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${RESET_PREFIX + email}))`;
    const claimed = await tx.verificationToken.deleteMany({ where: { token: row.token, identifier: row.identifier, expires: { gt: new Date() } } });
    if (claimed.count !== 1) return false;
    const updated = await tx.user.updateMany({
      where: { id: user.id, deletedAt: null },
      data: { passwordHash, emailVerified: new Date() },
    });
    if (updated.count !== 1) return false;
    await tx.verificationToken.deleteMany({ where: { identifier: { in: [PREFIX + email, RESET_PREFIX + email] } } });
    return true;
  });
  if (!consumed) return { ok: false, error: "invalid" };

  await writeAuditLog({
    actorId: user.id,
    action: row.identifier.startsWith(RESET_PREFIX) ? "user.password_reset" : "user.password_setup",
    entityType: "User",
    entityId: user.id,
    after: { email },
  }).catch(() => console.error("[auth] password change audit failed"));

  return { ok: true };
}
