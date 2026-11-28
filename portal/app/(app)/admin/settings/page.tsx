import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/page-header";
import { createClient } from "@/lib/supabase/server";
import { formatStampIST } from "@/lib/time";

export const metadata: Metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: s, error } = await supabase.from("hospital_settings").select("*").eq("id", 1).maybeSingle();
  if (error || !s) {
    return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">Couldn&apos;t load settings: {error?.message ?? "no settings row"}</p>;
  }
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" description={`Hospital-wide details and booking rules. Last changed ${formatStampIST(s.updated_at)}.`} />
      <SettingsForm
        initial={{
          name: s.name ?? "", address: s.address ?? "", landmark: s.landmark ?? "", reception_phone: s.reception_phone ?? "",
          emergency_phone: s.emergency_phone ?? "", ambulance_phone: s.ambulance_phone ?? "", opd_hours: s.opd_hours ?? "",
          registration_fee: s.registration_fee, grace_minutes: s.grace_minutes, booking_window_days: s.booking_window_days,
          min_lead_minutes: s.min_lead_minutes, max_active_per_phone: s.max_active_per_phone, max_no_shows: s.max_no_shows,
        }}
      />
    </div>
  );
}
