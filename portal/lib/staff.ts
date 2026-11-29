// Who is signed in, and are they hospital staff? Used by every protected page.
// RLS in the database is the real protection; these guards make the UI clear and stop wasted requests.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "reception";

export type Staff = {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
};

type Session =
  | { status: "signed_out" }
  | { status: "no_access"; email: string; error?: string }
  | { status: "staff"; staff: Staff };

// cache(): one lookup per request, however many components ask.
export const getSession = cache(async (): Promise<Session> => {
  const supabase = await createClient();
  // getClaims() verifies the login token's signature locally (the project uses ES256 signing keys), so pages don't
  // wait for a round trip to Supabase Auth on every request. A tampered or expired token is rejected here, and the
  // database still enforces RLS with the same token.
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) return { status: "signed_out" };
  const user = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };

  const { data: profile, error } = await supabase
    .from("staff_profiles")
    .select("full_name, email, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) console.error("staff_profiles lookup failed:", error);
  if (!profile) return { status: "no_access", email: user.email ?? "", error: error?.message };

  const email = profile.email ?? user.email ?? "";
  return {
    status: "staff",
    staff: {
      userId: user.id,
      email,
      fullName: profile.full_name?.trim() || email.split("@")[0],
      role: profile.role === "admin" ? "admin" : "reception",
    },
  };
});

export async function getStaff(): Promise<Staff | null> {
  const s = await getSession();
  return s.status === "staff" ? s.staff : null;
}

export async function requireStaff(): Promise<Staff> {
  const s = await getSession();
  if (s.status === "signed_out") redirect("/login");
  if (s.status === "no_access") redirect("/no-access");
  return s.staff;
}

export async function requireAdmin(): Promise<Staff> {
  const staff = await requireStaff();
  if (staff.role !== "admin") redirect("/");
  return staff;
}
