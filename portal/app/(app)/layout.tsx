import { cookies } from "next/headers";
import { StaffProvider } from "@/components/staff-provider";
import { TopShell } from "@/components/top-shell";
import { HOSPITAL_NAME } from "@/lib/brand";
import { SIDEBAR_COOKIE } from "@/lib/sidebar";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  // Run the staff check and the hospital name lookup at the same time (RLS returns nothing to non-staff anyway).
  const [staff, { data: settings }, cookieStore] = await Promise.all([
    requireStaff(),
    supabase.from("hospital_settings").select("name").eq("id", 1).maybeSingle(),
    cookies(),
  ]);

  return (
    <StaffProvider staff={staff}>
      <TopShell hospitalName={settings?.name ?? HOSPITAL_NAME} initialCollapsed={cookieStore.get(SIDEBAR_COOKIE)?.value === "1"}>
        {children}
      </TopShell>
    </StaffProvider>
  );
}
