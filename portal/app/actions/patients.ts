"use server";

import { revalidatePath } from "next/cache";
import { friendlyError, type RpcResult } from "@/lib/errors";
import { requireStaff } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

export async function clearBookingPause(patientId: string): Promise<{ ok: boolean; message: string }> {
  await requireStaff();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_clear_booking_pause", { p_patient_id: patientId });
  if (error) return { ok: false, message: error.message };
  const res = data as RpcResult;
  if (!res?.ok) return { ok: false, message: friendlyError(res) };
  revalidatePath(`/patients/${patientId}`);
  revalidatePath("/patients");
  return { ok: true, message: "Phone booking re-enabled. Missed-visit count reset to 0." };
}
