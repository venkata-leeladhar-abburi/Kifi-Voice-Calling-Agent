"use client";

import { createContext, useContext } from "react";
import type { Staff } from "@/lib/staff";

const StaffContext = createContext<Staff | null>(null);

export function StaffProvider({ staff, children }: { staff: Staff; children: React.ReactNode }) {
  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}

/** The signed-in staff member (role, name). Only available inside the app layout. */
export function useStaff(): Staff {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error("useStaff must be used inside <StaffProvider>");
  return staff;
}
