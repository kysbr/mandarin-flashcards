// Who is signed in, plus the sign-up / log-in / log-out actions.
// Accounts are optional: with no account, everything works as a guest.

import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { flushSync, forgetLocalCopy, switchAccount } from "./store";
import { siteUrl, supabase } from "./supabase";

export interface Account {
  id: string;
  email: string;
  name: string | null;
}

export interface AuthState {
  /** "loading" only while an existing session is being restored on page load. */
  status: "loading" | "guest" | "user";
  account: Account | null;
  /** True after opening a password-reset link, until a new password is set. */
  recovering: boolean;
}

let auth: AuthState = { status: supabase ? "loading" : "guest", account: null, recovering: false };
const listeners = new Set<() => void>();
function setAuth(next: Partial<AuthState>) {
  auth = { ...auth, ...next };
  listeners.forEach((l) => l());
}

export const useAuth = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => auth,
  );

const toAccount = (session: Session | null): Account | null => {
  const u = session?.user;
  if (!u) return null;
  const meta = u.user_metadata ?? {};
  return { id: u.id, email: u.email ?? "", name: meta.full_name ?? meta.name ?? null };
};

// Where to go after coming back from Google (the redirect lands on the site root).
const RETURN_KEY = "ziflash:returnTo";

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    const account = toAccount(session);
    setAuth({
      status: account ? "user" : "guest",
      account,
      recovering: event === "PASSWORD_RECOVERY" ? true : auth.recovering,
    });
    // Supabase calls must not run inside this callback, so hand off to the store afterwards.
    setTimeout(() => switchAccount(account?.id ?? null), 0);
  });
}

/** Turn Supabase's error messages into plain advice. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Try again or reset your password.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "There's already an account with this email. Log in instead.";
  if (m.includes("email not confirmed")) return "Confirm your email first: open the link we sent to your inbox.";
  if (m.includes("password should be") || m.includes("weak password")) return "Choose a longer password: at least 8 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("unable to validate email") || m.includes("invalid email")) return "That doesn't look like an email address.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the server. Check your connection and try again.";
  if (m.includes("same password") || m.includes("different from the old"))
    return "Your new password must be different from the old one.";
  return message;
}

export type Result = { ok: true; message?: string } | { ok: false; error: string };

const notConfigured: Result = { ok: false, error: "Accounts aren't set up on this site yet." };

async function run(fn: () => Promise<{ error: { message: string } | null }>, success?: string): Promise<Result> {
  if (!supabase) return notConfigured;
  try {
    const { error } = await fn();
    return error ? { ok: false, error: friendly(error.message) } : { ok: true, message: success };
  } catch (e) {
    return { ok: false, error: friendly(e instanceof Error ? e.message : String(e)) };
  }
}

export const logIn = (email: string, password: string) =>
  run(() => supabase!.auth.signInWithPassword({ email, password }));

/** Sign up. If the project asks people to confirm their email, there's no session until they do. */
export async function signUp(email: string, password: string): Promise<Result & { confirm?: boolean }> {
  if (!supabase) return notConfigured;
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: siteUrl() },
    });
    if (error) return { ok: false, error: friendly(error.message) };
    // Supabase returns a user with no identities when the email is already taken.
    if (data.user && data.user.identities?.length === 0)
      return { ok: false, error: "There's already an account with this email. Log in instead." };
    return { ok: true, confirm: !data.session };
  } catch (e) {
    return { ok: false, error: friendly(e instanceof Error ? e.message : String(e)) };
  }
}

export function continueWithGoogle(returnTo: string) {
  sessionStorage.setItem(RETURN_KEY, returnTo);
  return run(() =>
    supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: siteUrl() } }),
  );
}

/** The route to show after returning from Google, read once. */
export function takeReturnTo(): string | null {
  const to = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  return to;
}

export const sendPasswordReset = (email: string) =>
  run(
    () => supabase!.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() }),
    "If there's an account for that email, a reset link is on its way.",
  );

export async function setNewPassword(password: string): Promise<Result> {
  const r = await run(() => supabase!.auth.updateUser({ password }));
  if (r.ok) setAuth({ recovering: false });
  return r;
}

/** Log out after saving anything not yet in the account. Progress stays in the account. */
export async function logOut(): Promise<Result> {
  if (!supabase) return notConfigured;
  const id = auth.account?.id;
  const saved = await flushSync();
  if (!saved && !confirm("Your latest answers haven't been saved to your account yet. Log out anyway?")) {
    return { ok: false, error: "Still signed in. Try again once you're back online." };
  }
  const r = await run(() => supabase!.auth.signOut());
  if (r.ok && id) forgetLocalCopy(id);
  return r;
}
