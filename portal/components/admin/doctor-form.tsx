"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { createDoctor, updateDoctor, type DoctorInput } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export type DoctorRecord = DoctorInput & { id?: string; code?: string };

const EMPTY: DoctorInput = {
  full_name: "", gender: null, department_code: "", designation: "", qualification: "", experience_years: null,
  languages: ["English", "Hindi"], consultation_fee: 500, slot_minutes: 15, special_interests: "", room: "",
};

export function DoctorForm({
  doctor, departments, onDone,
}: { doctor?: DoctorRecord; departments: { code: string; name: string; slot_minutes: number }[]; onDone?: () => void }) {
  const router = useRouter();
  const [d, setD] = useState<DoctorInput>(doctor ?? EMPTY);
  const [fee, setFee] = useState(String((doctor ?? EMPTY).consultation_fee));
  const [slot, setSlot] = useState(String((doctor ?? EMPTY).slot_minutes));
  const [exp, setExp] = useState(doctor?.experience_years != null ? String(doctor.experience_years) : "");
  const [lang, setLang] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof DoctorInput>(k: K, v: DoctorInput[K]) => setD((p) => ({ ...p, [k]: v }));
  const slotChanged = doctor && Number(slot) !== doctor.slot_minutes;

  function addLang() {
    const v = lang.trim().replace(/,$/, "");
    if (v && !d.languages.some((l) => l.toLowerCase() === v.toLowerCase())) set("languages", [...d.languages, v]);
    setLang("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: DoctorInput = { ...d, consultation_fee: Number(fee), slot_minutes: Number(slot), experience_years: exp ? Number(exp) : null };
    setError(null);
    start(async () => {
      const res = doctor?.id ? await updateDoctor(doctor.id, input) : await createDoctor(input);
      if (!res.ok) return setError(res.message);
      toast.success(res.message);
      if (!doctor?.id && "id" in res) router.push(`/admin/doctors/${res.id}?tab=schedule`);
      else if (slotChanged) toast.info("Slot length changed. Go to Weekly schedule → Apply to future slots so new bookings use it.");
      onDone?.();
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="dname" label="Full name" className="sm:col-span-2">
          <Input id="dname" value={d.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="Dr. Asha Menon" required />
        </Field>
        <Field id="ddept" label="Department">
          <Select
            value={d.department_code}
            onValueChange={(v) => {
              set("department_code", v);
              if (!doctor) setSlot(String(departments.find((x) => x.code === v)?.slot_minutes ?? slot));
            }}
          >
            <SelectTrigger id="ddept" className="h-10 w-full bg-card"><SelectValue placeholder="Choose" /></SelectTrigger>
            <SelectContent>{departments.map((x) => <SelectItem key={x.code} value={x.code}>{x.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field id="dgender" label="Gender">
          <Select value={d.gender ?? "none"} onValueChange={(v) => set("gender", v === "none" ? null : (v as "M" | "F" | "O"))}>
            <SelectTrigger id="dgender" className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not set</SelectItem>
              <SelectItem value="F">Female</SelectItem>
              <SelectItem value="M">Male</SelectItem>
              <SelectItem value="O">Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field id="ddesig" label="Designation">
          <Input id="ddesig" value={d.designation} onChange={(e) => set("designation", e.target.value)} placeholder="Senior Consultant" />
        </Field>
        <Field id="dqual" label="Qualification">
          <Input id="dqual" value={d.qualification} onChange={(e) => set("qualification", e.target.value)} placeholder="MBBS, MS (Ortho)" />
        </Field>
        <Field id="dfee" label="Consultation fee (Rs)">
          <Input id="dfee" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value.replace(/\D/g, ""))} required />
        </Field>
        <Field id="dslot" label="Slot length (minutes)" hint={slotChanged ? "Changed: rebuild future slots on the Weekly schedule tab." : "Time per patient."}>
          <Input id="dslot" inputMode="numeric" value={slot} onChange={(e) => setSlot(e.target.value.replace(/\D/g, ""))} required />
        </Field>
        <Field id="dexp" label="Experience (years)">
          <Input id="dexp" inputMode="numeric" value={exp} onChange={(e) => setExp(e.target.value.replace(/\D/g, "").slice(0, 2))} />
        </Field>
        <Field id="droom" label="Room">
          <Input id="droom" value={d.room} onChange={(e) => set("room", e.target.value)} placeholder="OPD-12" />
        </Field>
        <Field id="dlang" label="Languages" className="sm:col-span-2" hint="Asha tells callers which languages the doctor speaks. Press Enter to add.">
          <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
            {d.languages.map((l) => (
              <span key={l} className="inline-flex h-7 items-center gap-1 rounded-md bg-secondary pr-1 pl-2.5 text-sm">
                {l}
                <button type="button" onClick={() => set("languages", d.languages.filter((x) => x !== l))} className="rounded p-0.5 text-muted-foreground hover:text-foreground" aria-label={`Remove ${l}`}>
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            <input
              id="dlang"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addLang();
                } else if (e.key === "Backspace" && !lang && d.languages.length) set("languages", d.languages.slice(0, -1));
              }}
              onBlur={addLang}
              placeholder={d.languages.length ? "" : "e.g. Telugu"}
              className="h-7 min-w-24 flex-1 bg-transparent text-sm outline-none"
            />
          </div>
        </Field>
        <Field id="dint" label="Special interests" className="sm:col-span-2">
          <Textarea id="dint" value={d.special_interests} onChange={(e) => set("special_interests", e.target.value)} rows={2} className="bg-card" placeholder="Knee replacement, sports injuries" />
        </Field>
      </div>
      <FormMessage error={error} />
      <div className="flex justify-end gap-2">
        {onDone ? <Button type="button" variant="outline" onClick={onDone}>Cancel</Button> : null}
        <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} {doctor?.id ? "Save profile" : "Add doctor"}</Button>
      </div>
    </form>
  );
}
