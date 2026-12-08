import Link from "next/link";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { InventMark } from "@/components/site/InventMark";
import { SiteTheme } from "@/components/site/SiteTheme";
import { createPasswordResetToken } from "@/lib/auth/password-setup";
import { sendEmail } from "@/lib/email/ses";
import { noIndex } from "@/lib/seo";
import { siteOrigin } from "@/lib/ticket";
import "@/app/site.css";

export const metadata = { ...noIndex, title: "Forgot password", referrer: "no-referrer" as const };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;

  async function requestReset(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      after(async () => {
        try {
          const token = await createPasswordResetToken(email);
          if (!token) return;
          const link = siteOrigin() + "/set-password?token=" + encodeURIComponent(token);
          await sendEmail({
            to: email,
            subject: "Reset your IITB INV.ENT password",
            action: "user.password_reset_email",
            text: "We received a request to reset your IITB INV.ENT password. Open the following link within 30 minutes: " + link + "\n\nIf you did not request this, ignore this email. Your password will remain unchanged.",
            html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#14213d"><h1 style="font-size:24px">IIT Bombay INV.ENT</h1><h2>Reset your password</h2><p>We received a request to reset your IITB INV.ENT password. Use the link below within 30 minutes.</p><p><a href="${link}" style="display:inline-block;background:#145bef;color:white;padding:12px 20px;text-decoration:none">Reset password</a></p><p>If you did not request this, ignore this email. Your password will remain unchanged.</p><p>Questions? support@iitbinvent.com</p></div>`,
          });
        } catch {
          console.error("[auth] password reset request failed");
        }
      });
    }
    redirect("/forgot-password?sent=1");
  }

  return <div className="site"><SiteTheme /><main className="site-auth"><div className="site-auth-card">
    <Link href="/" className="site-auth-mark" aria-label="IITB INV.ENT home"><InventMark style={{ fontSize: 34 }} /></Link>
    <p className="site-kicker is-blue">IITB INV.ENT · Account</p>
    <h1>Forgot password?</h1>
    <p className="lead" style={{ marginTop: 18 }}>Enter the email address you used to register. We’ll send you a link to reset your password.</p>
    {sent === "1" ? <p className="site-alert is-ok" style={{ marginTop: 24 }} role="status">If an active account exists for this email, a reset link will be sent. Check your inbox and spam folder. The link is valid for 30 minutes.</p> : null}
    <form action={requestReset} className="site-auth-form">
      <label className="site-field"><span className="label">Email</span><input type="email" name="email" required maxLength={254} autoComplete="email" className="site-input" placeholder="you@example.com" /></label>
      <div className="site-form-foot"><button type="submit" className="site-btn" style={{ width: "100%" }}>Send reset link</button></div>
    </form>
    <p className="site-auth-foot"><Link href="/login">← Back to login</Link></p>
  </div></main></div>;
}
