import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { continueWithGoogle, logIn, sendPasswordReset, setNewPassword, signUp, useAuth } from "../lib/auth";
import { dayKey } from "../lib/dates";
import { hasProgress } from "../lib/merge";
import { useProgress } from "../lib/store";
import { currentStreak } from "../lib/streaks";
import { accountsEnabled } from "../lib/supabase";

const MIN_PASSWORD = 8;

/** Where to send people once they're signed in: back where they came from, or the dashboard. */
function useDestination() {
  const state = useLocation().state as { from?: string; error?: string } | null;
  return { to: state?.from ?? "/dashboard", error: state?.error };
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="google-g">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function AuthLayout({ title, lede, children }: { title: string; lede: ReactNode; children: ReactNode }) {
  return (
    <section className="view view-auth">
      <div className="auth-card">
        <span className="auth-logo" aria-hidden="true">字</span>
        <h2 className="auth-title">{title}</h2>
        <p className="auth-lede">{lede}</p>
        {accountsEnabled ? (
          children
        ) : (
          <p className="auth-alert" role="alert">
            Accounts aren't set up on this site yet. You can still study as a guest: your progress is saved in this browser.
          </p>
        )}
      </div>
      <aside className="auth-aside">
        <h3>Why make an account?</h3>
        <ul>
          <li><span className="feature-zh" aria-hidden="true">存</span><div><strong>Never lose progress</strong><p>Your words, review schedule and streak are saved to your account, not just this browser.</p></div></li>
          <li><span className="feature-zh" aria-hidden="true">机</span><div><strong>Study on any device</strong><p>Start on your laptop, keep going on your phone. Everything stays in sync.</p></div></li>
          <li><span className="feature-zh" aria-hidden="true">免</span><div><strong>Free, and optional</strong><p>Just want to flip some cards? Use Zì Flash as a guest. Nothing to sign up for.</p></div></li>
        </ul>
        <Link to="/levels" className="auth-guest">Continue as a guest →</Link>
      </aside>
    </section>
  );
}

function Alert({ error, message }: { error?: string | null; message?: string | null }) {
  if (error) return <p className="auth-alert" role="alert">{error}</p>;
  if (message) return <p className="auth-alert ok" role="status">{message}</p>;
  return null;
}

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  hint?: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="field-password">
        <input
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={autoComplete === "new-password" ? MIN_PASSWORD : undefined}
          required
        />
        <button type="button" className="field-toggle" onClick={() => setShown(!shown)} aria-pressed={shown}>
          {shown ? "Hide" : "Show"}
        </button>
      </span>
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function GoogleButton({ returnTo, onError }: { returnTo: string; onError: (e: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn btn-google"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await continueWithGoogle(returnTo); // leaves the page on success
          if (!r.ok) {
            onError(r.error);
            setBusy(false);
          }
        }}
      >
        <GoogleIcon /> Continue with Google
      </button>
      <div className="auth-divider"><span>or with email</span></div>
    </>
  );
}

export function LogIn() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const dest = useDestination();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(dest.error ?? null);
  const [busy, setBusy] = useState(false);

  if (status === "user") return <Navigate to={dest.to} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await logIn(email.trim(), password);
    setBusy(false);
    if (r.ok) navigate(dest.to, { replace: true });
    else setError(r.error);
  }

  return (
    <AuthLayout title="Welcome back" lede="Log in to pick up where you left off, on any device.">
      <GoogleButton returnTo={dest.to} onError={setError} />
      <form className="auth-form" onSubmit={submit}>
        <Alert error={error} />
        <label className="field">
          <span className="field-label">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <Link to="/forgot-password" state={{ email }} className="auth-link-small">Forgot your password?</Link>
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <p className="auth-switch">
        New to Zì Flash? <Link to="/signup" state={{ from: dest.to }}>Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export function SignUp() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const dest = useDestination();
  const progress = useProgress();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (status === "user" && !sentTo) return <Navigate to={dest.to} replace />;

  if (sentTo) {
    return (
      <AuthLayout title="Check your inbox" lede={<>We sent a link to <strong>{sentTo}</strong>. Open it to confirm your email and finish signing up.</>}>
        <p className="auth-note">
          Didn't get it? Check your spam folder, or <button className="link-button" onClick={() => setSentTo(null)}>try again</button>.
        </p>
        <Link to="/levels" className="btn btn-ghost auth-submit">Keep studying meanwhile</Link>
      </AuthLayout>
    );
  }

  const words = Object.keys(progress.cards).length;
  const streak = currentStreak(progress.activity, dayKey());

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Choose a longer password: at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    const r = await signUp(email.trim(), password);
    setBusy(false);
    if (!r.ok) setError(r.error);
    else if (r.confirm) setSentTo(email.trim());
    else navigate(dest.to, { replace: true });
  }

  return (
    <AuthLayout title="Create your account" lede="Free. Keeps your words, review schedule and streak safe on every device.">
      {hasProgress(progress) && (
        <p className="auth-carry">
          <strong>Your progress comes with you.</strong> The {words} {words === 1 ? "word" : "words"}
          {streak > 0 ? ` and ${streak} day streak` : ""} on this device will be saved to your new account.
        </p>
      )}
      <GoogleButton returnTo={dest.to} onError={setError} />
      <form className="auth-form" onSubmit={submit}>
        <Alert error={error} />
        <label className="field">
          <span className="field-label">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <PasswordField
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD} characters.`}
        />
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login" state={{ from: dest.to }}>Log in</Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const initial = (useLocation().state as { email?: string } | null)?.email ?? "";
  const [email, setEmail] = useState(initial);
  const [result, setResult] = useState<{ error?: string; message?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await sendPasswordReset(email.trim());
    setBusy(false);
    setResult(r.ok ? { message: r.message } : { error: r.error });
  }

  return (
    <AuthLayout title="Reset your password" lede="Enter your email and we'll send you a link to choose a new password.">
      <form className="auth-form" onSubmit={submit}>
        <Alert error={result?.error} message={result?.message} />
        <label className="field">
          <span className="field-label">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
      </form>
      <p className="auth-switch">
        Remembered it? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const { status, recovering } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status === "loading") return <section className="view view-auth" aria-busy="true" />;

  if (status !== "user") {
    return (
      <AuthLayout title="Link expired" lede="This reset link has expired or was already used.">
        <Link to="/forgot-password" className="btn btn-primary auth-submit">Send a new link</Link>
      </AuthLayout>
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) return setError(`Choose a longer password: at least ${MIN_PASSWORD} characters.`);
    if (password !== confirmPassword) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const r = await setNewPassword(password);
    setBusy(false);
    if (r.ok) navigate("/dashboard", { replace: true, state: { notice: "Your password has been changed." } });
    else setError(r.error);
  }

  return (
    <AuthLayout
      title={recovering ? "Choose a new password" : "Change your password"}
      lede="Pick something you haven't used here before."
    >
      <form className="auth-form" onSubmit={submit}>
        <Alert error={error} />
        <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" hint={`At least ${MIN_PASSWORD} characters.`} />
        <PasswordField label="Repeat new password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </AuthLayout>
  );
}
