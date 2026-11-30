"use client";

import { useState, useTransition } from "react";
import { CalendarCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { OpenSlot } from "@/app/actions/appointments";
import { bookSlot, type BookingSlip } from "@/app/actions/booking";
import { BookingSlipDialog } from "@/components/booking-slip";
import { Combobox } from "@/components/combobox";
import { PatientPhoneField } from "@/components/patient-phone-field";
import { SlotPicker, dayLabel } from "@/components/slot-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RELATION_LABEL } from "@/lib/appointments";
import { tenDigits } from "@/lib/phone";
import { formatClock, todayIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export type Dept = { code: string; name: string; name_hi: string | null; location: string | null };
export type Doc = { id: string; code: string; full_name: string; gender: "M" | "F" | "O" | null; department_code: string; designation: string | null };
export type Prefill = { departmentCode: string; doctorId: string; date: string; slotId: string };

type Gender = "M" | "F" | "O";

export function BookForm({
  departments, doctors, bookingWindowDays, prefill, prefillPhone, staleSlot,
}: { departments: Dept[]; doctors: Doc[]; bookingWindowDays: number; prefill: Prefill | null; prefillPhone: string; staleSlot: boolean }) {
  // Step 1 — who
  const [dept, setDept] = useState<string | null>(prefill?.departmentCode ?? null);
  const [doctorId, setDoctorId] = useState<string>(prefill?.doctorId ?? "any");
  const [docGender, setDocGender] = useState<"any" | "M" | "F">("any");
  // Step 2 — when
  const [date, setDate] = useState(prefill?.date ?? todayIST());
  const [slot, setSlot] = useState<OpenSlot | null>(null);
  const [slotId, setSlotId] = useState<string | null>(prefill?.slotId ?? null);
  const [reloadKey, setReloadKey] = useState(0);
  // Step 3 — patient
  const [phone, setPhone] = useState(prefillPhone);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [relation, setRelation] = useState("self");
  const [visitType, setVisitType] = useState<"new" | "follow_up">("new");
  const [reason, setReason] = useState("");
  const [email, setEmail] = useState("");

  const [error, setError] = useState<string | null>(staleSlot ? "That slot was already taken. Pick another time." : null);
  const [slip, setSlip] = useState<BookingSlip | null>(null);
  const [pending, startTransition] = useTransition();

  const deptDoctors = doctors.filter((d) => d.department_code === dept);
  const selectSlot = (s: OpenSlot | null) => {
    setSlot(s);
    setSlotId(s?.id ?? null);
    setError(null);
  };

  const ageNum = age.trim() === "" ? null : Number(age);
  const ageInvalid = ageNum !== null && (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 120);
  const missing = [!slotId && "a time", !tenDigits(phone) && "a 10-digit mobile number", !name.trim() && "the patient's name", ageInvalid && "a valid age"].filter(Boolean) as string[];

  function resetPatient() {
    setPhone("");
    setName("");
    setAge("");
    setGender(null);
    setRelation("self");
    setVisitType("new");
    setReason("");
    setEmail("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing.length) {
      setError(`Add ${missing.join(", ")}.`);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await bookSlot({
        slotId: slotId!,
        phone,
        patientName: name,
        patientAge: ageNum,
        patientGender: gender,
        relation,
        visitType,
        reason,
        email,
      });
      if (res.ok) {
        setSlip(res.slip);
        toast.success(`Booked ${res.slip.booking_code}`);
        selectSlot(null);
        resetPatient();
        setReloadKey((k) => k + 1);
      } else {
        setError(res.message);
        if (res.code === "slot_taken" || res.code === "too_soon" || res.code === "slot_not_found") {
          selectSlot(null);
          setReloadKey((k) => k + 1);
        }
      }
    });
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="grid gap-6">
        <Card>
          <CardHeader><CardTitle><Step n={1} /> Who should they see?</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-[1.4fr_1.4fr_1fr]">
            <div className="grid gap-2">
              <Label htmlFor="dept">Department</Label>
              <Combobox
                id="dept"
                value={dept}
                onChange={(v) => {
                  setDept(v);
                  setDoctorId("any");
                  selectSlot(null);
                }}
                placeholder="Choose department"
                searchPlaceholder="Type e.g. ortho, skin, ENT"
                options={departments.map((d) => ({ value: d.code, label: d.name, keywords: [d.code, d.name_hi ?? ""], hint: d.location ?? undefined }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="doctor">Doctor</Label>
              <Select value={doctorId} onValueChange={setDoctorId} disabled={!dept}>
                <SelectTrigger id="doctor" className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any doctor</SelectItem>
                  {deptDoctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="docgender">Doctor gender</Label>
              <Select value={docGender} onValueChange={(v) => setDocGender(v as "any" | "M" | "F")} disabled={!dept}>
                <SelectTrigger id="docgender" className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any</SelectItem>
                  <SelectItem value="F">Female</SelectItem>
                  <SelectItem value="M">Male</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle><Step n={2} /> When?</CardTitle></CardHeader>
          <CardContent>
            <SlotPicker
              departmentCode={dept}
              doctorId={doctorId === "any" ? null : doctorId}
              gender={docGender === "any" ? null : docGender}
              bookingWindowDays={bookingWindowDays}
              date={date}
              onDateChange={(d) => {
                setDate(d);
                selectSlot(null);
              }}
              selectedId={slotId}
              onSelect={selectSlot}
              reloadKey={reloadKey}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="lg:sticky lg:top-20">
        <CardHeader><CardTitle><Step n={3} /> Patient</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <PatientPhoneField
            value={phone}
            onChange={setPhone}
            onFound={(p) => {
              if (!name.trim() && p.full_name) setName(p.full_name);
              if (!email.trim() && p.email) setEmail(p.email);
            }}
          />
          <div className="grid gap-2">
            <Label htmlFor="pname">Patient name</Label>
            <Input id="pname" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
          </div>
          <div className="grid grid-cols-[90px_1fr] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="age">Age</Label>
              <Input id="age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-invalid={ageInvalid || undefined} />
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Gender</legend>
              <Chips value={gender} onChange={(v) => setGender(v as Gender)} options={[["F", "Female"], ["M", "Male"], ["O", "Other"]]} />
            </fieldset>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="relation">Relation to caller</Label>
              <Select value={relation} onValueChange={setRelation}>
                <SelectTrigger id="relation" className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RELATION_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">Visit</legend>
              <Chips value={visitType} onChange={(v) => setVisitType(v as "new" | "follow_up")} options={[["new", "New"], ["follow_up", "Follow-up"]]} />
            </fieldset>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="reason">Reason <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={300} placeholder="In the patient's words, e.g. knee pain for 2 weeks" className="bg-card" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
          </div>

          <div className="rounded-lg border bg-secondary/50 p-3 text-sm" aria-live="polite">
            {slot ? (
              <p>
                <span className="font-medium">{slot.doctor_name}</span> · {dayLabel(date)}, {formatClock(slot.start_time)}
              </p>
            ) : (
              <p className="text-muted-foreground">No time picked yet.</p>
            )}
          </div>
          {error ? <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p> : null}
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? <Loader2 className="animate-spin" /> : <CalendarCheck />}
            Book appointment
          </Button>
        </CardContent>
      </Card>

      <BookingSlipDialog slip={slip} onClose={() => setSlip(null)} />
    </form>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground" aria-hidden>
      {n}
    </span>
  );
}

function Chips({ value, onChange, options }: { value: string | null; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="flex gap-1.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cn(
            "h-10 flex-1 rounded-lg border px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
            value === v ? "border-[var(--forest)] bg-[var(--forest)] font-medium text-white" : "bg-white hover:bg-[var(--tile)]",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
