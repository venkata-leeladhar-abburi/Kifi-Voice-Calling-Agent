"use client";

import { useState, useTransition } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { addWalkIn } from "@/app/actions/booking";
import { Combobox } from "@/components/combobox";
import { PatientPhoneField } from "@/components/patient-phone-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { tenDigits } from "@/lib/phone";
import { cn } from "@/lib/utils";

export type WalkInDoctor = { code: string; name: string; department: string; room: string | null; state: "now" | "later" | "off"; hint: string };

const GROUP = { now: "In OPD now", later: "Later today", off: "Not available now" } as const;

export function WalkInForm({ doctors }: { doctors: WalkInDoctor[] }) {
  const [doctor, setDoctor] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"M" | "F" | "O" | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const order = { now: 0, later: 1, off: 2 };
  const options = [...doctors]
    .sort((a, b) => order[a.state] - order[b.state] || a.name.localeCompare(b.name))
    .map((d) => ({
      value: d.code,
      label: `${d.name} · ${d.department}`,
      hint: d.hint,
      keywords: [d.department, d.code],
      group: GROUP[d.state],
    }));
  const chosen = doctors.find((d) => d.code === doctor);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ageNum = age ? Number(age) : null;
    const missing = [!doctor && "a doctor", !tenDigits(phone) && "a 10-digit mobile number", !name.trim() && "the patient's name"].filter(Boolean);
    if (missing.length) return setError(`Add ${missing.join(", ")}.`);
    if (ageNum !== null && ageNum > 120) return setError("Enter a valid age.");
    setError(null);
    startTransition(async () => {
      const res = await addWalkIn({ doctorCode: doctor!, phone, patientName: name, patientAge: ageNum, patientGender: gender, reason });
      if (res.ok) {
        toast.success(`${name.trim()} added to ${chosen?.name ?? "the"} queue · ${res.bookingCode}`);
        setPhone("");
        setName("");
        setAge("");
        setGender(null);
        setReason("");
      } else setError(res.message);
    });
  }

  return (
    <Card className="lg:sticky lg:top-20">
      <CardHeader><CardTitle>New walk-in</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="wdoctor">Doctor</Label>
            <Combobox id="wdoctor" value={doctor} onChange={setDoctor} options={options} placeholder="Choose doctor" searchPlaceholder="Doctor or department" />
            {chosen ? (
              <p className={cn("text-xs", chosen.state === "now" ? "text-green-700" : "text-amber-700")}>
                {chosen.hint}
                {chosen.room ? ` · Room ${chosen.room}` : ""}
              </p>
            ) : null}
          </div>
          <PatientPhoneField id="wphone" value={phone} onChange={setPhone} onFound={(p) => { if (!name.trim() && p.full_name) setName(p.full_name); }} />
          <div className="grid gap-2">
            <Label htmlFor="wname">Patient name</Label>
            <Input id="wname" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
          </div>
          <div className="grid grid-cols-[90px_1fr] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="wage">Age</Label>
              <Input id="wage" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))} />
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Gender</legend>
              <div className="flex gap-1.5">
                {([["F", "Female"], ["M", "Male"], ["O", "Other"]] as const).map(([v, l]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={gender === v}
                    onClick={() => setGender(v)}
                    className={cn(
                      "h-10 flex-1 rounded-lg border px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                      gender === v ? "border-[var(--forest)] bg-[var(--forest)] font-medium text-white" : "bg-white hover:bg-[var(--tile)]",
                    )}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="wreason">Reason <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="wreason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={300} className="bg-card" />
          </div>
          {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} Add to queue
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
