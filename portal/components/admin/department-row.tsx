"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil, Save } from "lucide-react";
import { toast } from "sonner";
import { updateDepartment, type DepartmentInput } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export type Dept = DepartmentInput & { code: string; doctors: number };

export function DepartmentEdit({ dept }: { dept: Dept }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<DepartmentInput>(dept);
  const [slot, setSlot] = useState(String(dept.slot_minutes));
  const [order, setOrder] = useState(dept.sort_order != null ? String(dept.sort_order) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof DepartmentInput>(k: K, v: DepartmentInput[K]) => setD((p) => ({ ...p, [k]: v }));

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} aria-label={`Edit ${dept.name}`}><Pencil /> Edit</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{dept.name} <span className="font-mono text-sm font-normal text-muted-foreground">{dept.code}</span></DialogTitle>
            <DialogDescription>Asha reads the name, location and services to callers.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              start(async () => {
                const res = await updateDepartment(dept.code, { ...d, slot_minutes: Number(slot), sort_order: order ? Number(order) : null });
                if (!res.ok) return setError(res.message);
                toast.success(res.message);
                setOpen(false);
              });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id={`n-${dept.code}`} label="Name"><Input id={`n-${dept.code}`} value={d.name} onChange={(e) => set("name", e.target.value)} /></Field>
              <Field id={`h-${dept.code}`} label="Name in Hindi"><Input id={`h-${dept.code}`} value={d.name_hi} onChange={(e) => set("name_hi", e.target.value)} lang="hi" /></Field>
              <Field id={`l-${dept.code}`} label="Location" className="sm:col-span-2"><Input id={`l-${dept.code}`} value={d.location} onChange={(e) => set("location", e.target.value)} placeholder="Block B, 1st floor" /></Field>
              <Field id={`s-${dept.code}`} label="Default slot (minutes)" hint="Used for new doctors in this department."><Input id={`s-${dept.code}`} inputMode="numeric" value={slot} onChange={(e) => setSlot(e.target.value.replace(/\D/g, ""))} /></Field>
              <Field id={`o-${dept.code}`} label="Order in lists"><Input id={`o-${dept.code}`} inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value.replace(/\D/g, ""))} /></Field>
              <Field id={`d-${dept.code}`} label="Description" className="sm:col-span-2"><Textarea id={`d-${dept.code}`} value={d.description} onChange={(e) => set("description", e.target.value)} rows={2} className="bg-card" /></Field>
              <Field id={`v-${dept.code}`} label="Services" className="sm:col-span-2"><Textarea id={`v-${dept.code}`} value={d.services} onChange={(e) => set("services", e.target.value)} rows={2} className="bg-card" /></Field>
            </div>
            <div className="grid gap-3 rounded-lg border p-3">
              <label className="flex items-center justify-between gap-3 text-sm">
                <span><span className="font-medium">Sunday OPD</span><span className="block text-xs text-muted-foreground">Open on Sundays</span></span>
                <Switch checked={d.sunday_opd} onCheckedChange={(v) => set("sunday_opd", v)} />
              </label>
              <label className="flex items-center justify-between gap-3 text-sm">
                <span><span className="font-medium">Active</span><span className="block text-xs text-muted-foreground">Inactive departments aren&apos;t offered and get no new slots</span></span>
                <Switch checked={d.is_active} onCheckedChange={(v) => set("is_active", v)} />
              </label>
            </div>
            <FormMessage error={error} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
