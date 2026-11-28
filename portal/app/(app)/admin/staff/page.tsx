import type { Metadata } from "next";
import { KeyMissingBanner } from "@/components/admin/field";
import { StaffManager } from "@/components/admin/staff-manager";
import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/staff";
import { hasServiceKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Staff" };
export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("staff_profiles").select("user_id, full_name, email, role, created_at").order("created_at");
  const canManage = hasServiceKey();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Staff" description="Who can sign in to this portal." />
      {!canManage ? <KeyMissingBanner what="add or remove staff logins" /> : null}
      <StaffManager staff={(data ?? []) as never} me={me.userId} canManage={canManage} />
    </div>
  );
}
