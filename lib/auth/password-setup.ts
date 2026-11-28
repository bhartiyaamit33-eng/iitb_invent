import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/admin/audit";

const PREFIX = "password-setup:";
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

type SetupAccount = { email: string; name: string };

async function accountForToken(token: string): Promise<SetupAccount | null> {
  if (!token || token.length < 32) return null;
  const row = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!row || !row.identifier.startsWith(PREFIX)) return null;
  if (row.expires.getTime() < Date.now()) return null;

  const email = row.identifier.slice(PREFIX.length);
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
  if (password.length < 8 || password.length > 200) {
    return { ok: false, error: "short" };
  }

  const row = token
    ? await prisma.verificationToken.findUnique({
        where: { token: hashToken(token) },
      })
    : null;
  if (!row || !row.identifier.startsWith(PREFIX) || row.expires.getTime() < Date.now()) {
    return { ok: false, error: "invalid" };
  }

  const email = row.identifier.slice(PREFIX.length);
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, deletedAt: true },
  });
  if (!user || user.deletedAt) return { ok: false, error: "invalid" };

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, emailVerified: new Date() },
    }),
    prisma.verificationToken.deleteMany({ where: { identifier: row.identifier } }),
  ]);

  await writeAuditLog({
    actorId: user.id,
    action: "user.password_setup",
    entityType: "User",
    entityId: user.id,
    after: { email },
  });

  return { ok: true };
}
