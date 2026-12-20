import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { logOut, useAuth } from "../lib/auth";
import { useSyncStatus } from "../lib/store";
import { accountsEnabled } from "../lib/supabase";

const SYNC_TEXT = {
  idle: "",
  syncing: "Saving…",
  saved: "Progress saved to your account",
  error: "Couldn't reach your account. Progress is kept on this device and will sync later.",
} as const;

export default function AccountMenu() {
  const { status, account } = useAuth();
  const sync = useSyncStatus();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on navigation, outside click or Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!accountsEnabled || status === "loading") return null;

  if (status === "guest" || !account) {
    return (
      <NavLink to="/login" state={{ from: pathname }} className="nav-login" aria-label="Log in">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-login-icon">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
        </svg>
        <span className="nav-login-text">Log in</span>
      </NavLink>
    );
  }

  const label = account.name ?? account.email;
  return (
    <div className="account" ref={ref}>
      <button
        className={`account-button sync-${sync}`}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={label}
      >
        {label.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="account-menu" role="menu">
          <div className="account-who">
            {account.name && <strong>{account.name}</strong>}
            <span>{account.email}</span>
          </div>
          {SYNC_TEXT[sync] && <p className={`account-sync sync-${sync}`}>{SYNC_TEXT[sync]}</p>}
          <Link to="/dashboard" role="menuitem">Dashboard</Link>
          <Link to="/reset-password" role="menuitem">Change password</Link>
          <button role="menuitem" onClick={() => void logOut()}>Log out</button>
        </div>
      )}
    </div>
  );
}
