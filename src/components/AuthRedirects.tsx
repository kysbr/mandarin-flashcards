import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { takeReturnTo, useAuth } from "../lib/auth";

/**
 * Google and email links bring people back to the site root (?code=… or
 * ?error=…). This sends them on to the right page and tidies the address bar.
 */
export default function AuthRedirects() {
  const { status, recovering } = useAuth();
  const navigate = useNavigate();
  const handledError = useRef(false);

  // A failed or expired link: show why on the log-in page.
  useEffect(() => {
    if (handledError.current) return;
    const params = new URLSearchParams(window.location.search);
    const description = params.get("error_description");
    if (!description) return;
    handledError.current = true;
    cleanUrl();
    const expired = /expired|invalid/i.test(description);
    navigate("/login", {
      replace: true,
      state: { error: expired ? "That link has expired or was already used. Try again." : description },
    });
  }, [navigate]);

  // A password-reset link: go straight to choosing a new password.
  useEffect(() => {
    if (recovering) {
      cleanUrl();
      navigate("/reset-password", { replace: true });
    }
  }, [recovering, navigate]);

  // Back from Google or an email confirmation: continue where they were.
  useEffect(() => {
    if (status !== "user") return;
    if (new URLSearchParams(window.location.search).has("code")) cleanUrl();
    const to = takeReturnTo();
    if (to && !recovering) navigate(to, { replace: true });
  }, [status, recovering, navigate]);

  return null;
}

function cleanUrl() {
  if (window.location.search) {
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
  }
}
