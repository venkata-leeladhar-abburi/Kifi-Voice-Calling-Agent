import Link from "next/link";
import { Footprints } from "lucide-react";
import { AppointmentActions } from "@/components/appointment-actions";
import { PhoneReveal } from "@/components/phone-reveal";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { patientLine, type Appointment } from "@/lib/appointments";

export function WalkInList({ rows, bookingWindowDays }: { rows: Appointment[]; bookingWindowDays: number }) {
  return (
    <Card className="gap-0 overflow-hidden pb-0">
      <CardHeader className="border-b pb-4">
        <CardTitle>Today&apos;s walk-ins <span className="ml-1 font-normal text-muted-foreground tabular-nums">{rows.length}</span></CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center text-sm text-muted-foreground">
            <Footprints className="size-7 opacity-60" />
            No walk-ins yet today.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="rtable w-full text-sm">
              <caption className="sr-only">Today&apos;s walk-in patients</caption>
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="w-24 px-4 py-2 font-medium">Added</th>
                  <th scope="col" className="px-3 py-2 font-medium">Patient</th>
                  <th scope="col" className="hidden px-3 py-2 font-medium md:table-cell">Doctor</th>
                  <th scope="col" className="w-36 px-3 py-2 font-medium">Status</th>
                  <th scope="col" className="w-44 px-4 py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-secondary/40">
                    <td className="px-4 py-3 font-medium tabular-nums">{a.time_label}</td>
                    <td className="px-3 py-3">
                      <Link href={`/appointments/${a.id}`} className="font-medium hover:text-primary hover:underline">{a.patient_name}</Link>
                      <span className="block text-xs text-muted-foreground">{patientLine(a)} · <span className="font-mono">{a.booking_code}</span></span>
                      <span className="block text-xs"><PhoneReveal phone={a.phone} /></span>
                    </td>
                    <td className="rt-show hidden px-3 py-3 md:table-cell">
                      {a.doctor_name}
                      <span className="block text-xs text-muted-foreground">{a.department_name}{a.room ? ` · Room ${a.room}` : ""}</span>
                    </td>
                    <td className="rt-end px-3 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3"><AppointmentActions appt={a} bookingWindowDays={bookingWindowDays} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
