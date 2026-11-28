// Supabase client for Client Components (runs in the browser, uses the logged-in user's session cookie).
import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./env";

export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
