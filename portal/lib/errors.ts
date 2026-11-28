// Database error codes → messages reception staff understand (PORTAL_SPEC section 10).

export type RpcResult = { ok: boolean; error?: string; message?: string; [key: string]: unknown };

export function friendlyError(res: Partial<RpcResult> | null | undefined): string {
  switch (res?.error) {
    case "slot_taken":
      return "This slot was just booked. Pick another time.";
    case "duplicate":
      return `This patient already has an appointment with this doctor that day${res.existing_booking_code ? ` (code ${res.existing_booking_code})` : ""}.`;
    case "booking_paused":
      return "Phone booking is paused for this number after missed appointments. Clear the pause on the patient page if appropriate.";
    case "invalid_phone":
      return "Enter a valid 10-digit mobile number.";
    case "too_soon":
      return "That time is too close. Choose a later slot.";
    case "bad_transition":
      return "This status change isn't allowed.";
    case "forbidden":
      return "You don't have permission for this.";
    case "not_reschedulable":
      return "Only booked or confirmed appointments can be moved.";
    default:
      return res?.message || "Something went wrong. Please try again.";
  }
}
