"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveSettings, type SettingsInput } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Text = "name" | "address" | "landmark" | "reception_phone" | "emergency_phone" | "ambulance_phone" | "opd_hours";
type Num = Exclude<keyof SettingsInput, Text>;

const RULES: { key: Num; label: string; hint: string; suffix: string }[] = [
  { key: "booking_window_days", label: "Booking window", hint: "How far ahead patients can book (max 14: slots are created 14 days ahead each night).", suffix: "days" },
  { key: "min_lead_minutes", label: "Minimum notice", hint: "Same-day slots must be at least this far away.", suffix: "min" },
  { key: "grace_minutes", label: "Grace period", hint: "Slot is held this long after the start time, then marked no-show.", suffix: "min" },
  { key: "max_active_per_phone", label: "Upcoming bookings per number", hint: "Limit for Asha. Reception can go over it.", suffix: "" },
  { key: "max_no_shows", label: "No-shows before pause", hint: "Phone booking pauses for a number after this many no-shows.", suffix: "" },
  { key: "registration_fee", label: "Registration fee", hint: "One-time fee for new patients, paid at the counter.", suffix: "Rs" },
];

export function SettingsForm({ initial }: { initial: SettingsInput }) {
  const [text, setText] = useState(() => ({
    name: initial.name, address: initial.address, landmark: initial.landmark, reception_phone: initial.reception_phone,
    emergency_phone: initial.emergency_phone, ambulance_phone: initial.ambulance_phone, opd_hours: initial.opd_hours,
  }));
  const [nums, setNums] = useState<Record<Num, string>>(() => Object.fromEntries(RULES.map((r) => [r.key, String(initial[r.key])])) as Record<Num, string>);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t = (k: Text) => ({ id: `set-${k}`, value: text[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setText((p) => ({ ...p, [k]: e.target.value })) });

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const input = { ...text, ...Object.fromEntries(RULES.map((r) => [r.key, Number(nums[r.key])])) } as SettingsInput;
          const res = await saveSettings(input);
          if (!res.ok) return setError(res.message);
          toast.success(res.message);
        });
      }}
    >
      <Card>
        <CardHeader><CardTitle>Hospital</CardTitle><CardDescription>Asha reads these to callers.</CardDescription></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="set-name" label="Hospital name" className="sm:col-span-2"><Input {...t("name")} required /></Field>
          <Field id="set-address" label="Address" className="sm:col-span-2"><Textarea {...t("address")} rows={2} className="bg-card" /></Field>
          <Field id="set-landmark" label="Landmark"><Input {...t("landmark")} /></Field>
          <Field id="set-opd_hours" label="OPD hours"><Input {...t("opd_hours")} placeholder="Mon–Sat 9 AM – 8 PM" /></Field>
          <Field id="set-reception_phone" label="Reception phone"><Input {...t("reception_phone")} inputMode="tel" /></Field>
          <Field id="set-emergency_phone" label="Emergency phone"><Input {...t("emergency_phone")} inputMode="tel" /></Field>
          <Field id="set-ambulance_phone" label="Ambulance phone"><Input {...t("ambulance_phone")} inputMode="tel" /></Field>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Booking rules</CardTitle><CardDescription>Apply to Asha and the portal from the next booking.</CardDescription></CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {RULES.map((r) => (
            <Field key={r.key} id={`set-${r.key}`} label={r.label} hint={r.hint}>
              <div className="relative">
                <Input id={`set-${r.key}`} inputMode="numeric" value={nums[r.key]} onChange={(e) => setNums((p) => ({ ...p, [r.key]: e.target.value.replace(/\D/g, "") }))} className="pr-12 tabular-nums" required />
                {r.suffix ? <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{r.suffix}</span> : null}
              </div>
            </Field>
          ))}
        </CardContent>
      </Card>
      <FormMessage error={error} />
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Save settings</Button>
      </div>
    </form>
  );
}
