import Link from "next/link";
import { redirect } from "next/navigation";
import { InventMark } from "@/components/site/InventMark";
import { SiteTheme } from "@/components/site/SiteTheme";
import { consumePasswordSetupToken, readPasswordSetupToken } from "@/lib/auth/password-setup";
import { noIndex } from "@/lib/seo";
import "@/app/site.css";

export const metadata = {
  ...noIndex,
  referrer: "no-referrer" as const,
  title: "Choose a password",
  description: "Set the password for your IITB INV.ENT account.",
};

type SearchParams = Promise<{ token?: string; error?: string }>;

export default async function SetPasswordPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const token = String(params.token ?? "");
  const account = token ? await readPasswordSetupToken(token) : null;

  async function setPasswordAction(formData: FormData) {
    "use server";
    const submitted = String(formData.get("token") ?? "");
    const password = String(formData.get("password") ?? "");
    const confirm = String(formData.get("confirm") ?? "");
    const back = `/set-password?token=${encodeURIComponent(submitted)}`;

    if (password !== confirm) {
      redirect(`${back}&error=mismatch`);
    }

    const result = await consumePasswordSetupToken(submitted, password);
    if (!result.ok) {
      redirect(result.error === "short" ? `${back}&error=short` : "/set-password?error=invalid");
    }
    redirect("/login?passwordSet=1");
  }

  return (
    <div className="site">
      <SiteTheme />
      <main className="site-auth">
        <div className="site-auth-card">
          <Link href="/" className="site-auth-mark" aria-label="IITB INV.ENT home">
            <InventMark style={{ fontSize: 34 }} />
          </Link>
          <p className="site-kicker is-blue">IITB INV.ENT · Account</p>
          <h1>Choose a password</h1>

          {!account ? (
            <>
              <p className="lead" style={{ marginTop: 18 }}>
                This link is invalid or has expired. Request a new password reset link.
              </p>
              <p className="site-auth-foot">
                <Link href="/forgot-password">Request a new link</Link>{" · "}<Link href="/login">Go to sign in</Link>
              </p>
            </>
          ) : (
            <>
              <p className="lead" style={{ marginTop: 18 }}>
                Set a password for <strong>{account.name}</strong> ({account.email}). You will
                then sign in at the portal with this email.
              </p>
              {params.error === "mismatch" ? (
                <p className="site-alert is-error" style={{ marginTop: 24 }} role="alert">
                  The two passwords do not match.
                </p>
              ) : null}
              {params.error === "short" ? (
                <p className="site-alert is-error" style={{ marginTop: 24 }} role="alert">
                  Use at least 8 characters and at most 72 UTF-8 bytes.
                </p>
              ) : null}
              <form action={setPasswordAction} className="site-auth-form">
                <input type="hidden" name="token" value={token} />
                <label className="site-field">
                  <span className="label">New password</span>
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="site-input"
                    data-testid="set-password"
                  />
                  <span className="hint">At least 8 characters (maximum 72 UTF-8 bytes).</span>
                </label>
                <label className="site-field">
                  <span className="label">Confirm password</span>
                  <input
                    type="password"
                    name="confirm"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className="site-input"
                    data-testid="set-password-confirm"
                  />
                </label>
                <div className="site-form-foot">
                  <button
                    type="submit"
                    className="site-btn"
                    style={{ width: "100%" }}
                    data-testid="set-password-submit"
                  >
                    Save password and continue
                  </button>
                </div>
              </form>
              <p className="site-auth-foot">
                After this, sign in at <Link href="/login">iitbinvent.com/login</Link>.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
