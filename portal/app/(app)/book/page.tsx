import type { Metadata } from "next";
import { BookForm, type Dept, type Doc, type Prefill } from "@/components/book-form";
import { PageHeader } from "@/components/page-header";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/time";

export const metadata: Metadata = { title: "Book" };
export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BookPage({ searchParams }: { searchParams: Promise<{ slot?: string; phone?: string }> }) {
  await requireStaff();
  const { slot, phone } = await searchParams;
  const supabase = await createClient();

  const [depts, docs, settings, slotRow] = await Promise.all([
    supabase.from("departments").select("code, name, name_hi, location").eq("is_active", true).order("sort_order").order("name"),
    supabase.from("doctors").select("id, code, full_name, gender, department_code, designation").eq("is_active", true).order("full_name"),
    supabase.from("hospital_settings").select("booking_window_days").eq("id", 1).maybeSingle(),
    slot && UUID.test(slot)
      ? supabase.from("slots").select("id, slot_date, start_time, doctor_id, status, doctors(department_code)").eq("id", slot).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // Coming from Doctor schedule: preselect that slot if it is still open.
  let prefill: Prefill | null = null;
  const s = slotRow.data as { id: string; slot_date: string; doctor_id: string; status: string; doctors: { department_code: string } | { department_code: string }[] | null } | null;
  if (s && s.status === "open" && s.slot_date >= todayIST()) {
    const d = Array.isArray(s.doctors) ? s.doctors[0] : s.doctors;
    if (d) prefill = { departmentCode: d.department_code, doctorId: s.doctor_id, date: s.slot_date, slotId: s.id };
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Book an appointment" description="For a patient at the desk or on the phone." />
      <BookForm
        departments={(depts.data ?? []) as Dept[]}
        doctors={(docs.data ?? []) as Doc[]}
        bookingWindowDays={settings.data?.booking_window_days ?? 14}
        prefill={prefill}
        prefillPhone={phone ?? ""}
        staleSlot={!!slot && !prefill}
      />
    </div>
  );
}
