// Supabase handles accounts (email + password, Google) and stores each
// user's progress. Without the two env variables the site still works fully,
// just without accounts: everything stays in this browser.

import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          // PKCE puts ?code= in the query string, which leaves the #/route hash alone.
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;

export const accountsEnabled = supabase !== null;

/** Where Supabase sends people back after Google or an email link: the site root, without the #/route. */
export const siteUrl = () => window.location.origin + window.location.pathname;
