"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, UserRound } from "lucide-react";
import { lookupPatient, type PatientLookup } from "@/app/actions/booking";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tenDigits } from "@/lib/phone";

/** 10-digit mobile input. When complete, shows the existing patient, their upcoming visits and any booking pause. */
export function PatientPhoneField({
  id = "phone", value, onChange, onFound,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  onFound?: (p: NonNullable<PatientLookup["patient"]>) => void;
}) {
  const [result, setResult] = useState<PatientLookup | null>(null);
  const [loading, setLoading] = useState(false);
  const ten = tenDigits(value);

  useEffect(() => {
    if (!ten) {
      setResult(null);
      return;
    }
    let stale = false;
    setLoading(true);
    lookupPatient(ten).then((r) => {
      if (stale) return;
      setResult(r);
      setLoading(false);
      if (r.patient) onFound?.(r.patient);
    });
    return () => {
      stale = true;
    };
    // onFound is intentionally not a dependency: it changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ten]);

  const invalid = value.replace(/\D/g, "").length >= 10 && !ten;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Mobile number</Label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">+91</span>
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98765 43210"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d\s+-]/g, "").slice(0, 16))}
          aria-invalid={invalid || undefined}
          aria-describedby={`${id}-help`}
          className="pl-11 tabular-nums"
          required
        />
        {loading ? <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" /> : null}
      </div>
      <div id={`${id}-help`} aria-live="polite">
        {invalid ? <p className="text-xs text-destructive">Enter a 10-digit Indian mobile number.</p> : null}
        {result?.patient ? (
          <div className="mt-1 grid gap-2 rounded-lg border bg-secondary/60 p-3 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <UserRound className="size-4 text-primary" />
              Existing patient{result.patient.full_name ? `: ${result.patient.full_name}` : ""}
              {result.patient.no_show_count ? (
                <span className="text-xs font-normal text-muted-foreground">· {result.patient.no_show_count} missed</span>
              ) : null}
            </p>
            {result.patient.booking_paused ? (
              <p className="flex items-start gap-2 text-xs text-amber-800">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                Phone booking is paused after missed visits. You can still book here.
              </p>
            ) : null}
            {result.upcoming.length ? (
              <ul className="grid gap-1 text-xs text-muted-foreground">
                {result.upcoming.map((u) => (
                  <li key={u.id}>
                    <Link href={`/appointments/${u.id}`} className="font-mono font-semibold text-foreground hover:text-primary hover:underline">
                      {u.booking_code}
                    </Link>{" "}
                    {u.patient_name} · {u.doctor_name} · {u.date_label}, {u.time_label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">No upcoming appointments.</p>
            )}
          </div>
        ) : result && ten ? (
          <p className="text-xs text-muted-foreground">New number. A patient record is created when you book.</p>
        ) : null}
      </div>
    </div>
  );
}
