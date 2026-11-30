"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, RefreshCw, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { addStaff, removeStaff, setStaffRole } from "@/app/actions/admin";
import { Field, FormMessage } from "@/components/admin/field";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLE_LABEL, initials } from "@/lib/format";
import { formatStampIST } from "@/lib/time";

type Member = { user_id: string; full_name: string | null; email: string | null; role: "admin" | "reception"; created_at: string };

/** A readable random temporary password, generated in this browser (never sent anywhere except to create the user). */
function tempPassword() {
  const words = "Teal Lotus River Cedar Amber Maple Coral Swift Bright Calm".split(" ");
  const a = new Uint32Array(3);
  crypto.getRandomValues(a);
  return `${words[a[0] % words.length]}-${words[a[1] % words.length]}-${1000 + (a[2] % 9000)}`;
}

export function StaffManager({ staff, me, canManage }: { staff: Member[]; me: string; canManage: boolean }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"admin" | "reception">("reception");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [removing, setRemoving] = useState<Member | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const openAdd = () => { setEmail(""); setName(""); setRole("reception"); setPassword(tempPassword()); setError(null); setOpen(true); };

  return (
    <>
      <div className="mb-5 flex justify-end">
        <Button onClick={openAdd} disabled={!canManage}><UserPlus /> Add staff</Button>
      </div>
      <div className="overflow-x-auto rounded-[20px] bg-card">
        <table className="rtable w-full text-sm">
          <caption className="sr-only">Staff with portal access</caption>
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-4 py-3 font-medium">Name</th>
              <th scope="col" className="w-44 px-3 py-3 font-medium">Role</th>
              <th scope="col" className="hidden px-3 py-3 font-medium md:table-cell">Added</th>
              <th scope="col" className="px-4 py-3"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {staff.map((m) => {
              const self = m.user_id === me;
              const label = m.full_name || m.email || "Staff";
              return (
                <tr key={m.user_id} className="hover:bg-secondary/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8"><AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initials(label)}</AvatarFallback></Avatar>
                      <div className="min-w-0">
                        <p className="font-medium">{label}{self ? <span className="ml-2 text-xs font-normal text-muted-foreground">(you)</span> : null}</p>
                        <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    {self ? (
                      <span className="text-sm">{ROLE_LABEL[m.role]}</span>
                    ) : (
                      <Select
                        value={m.role}
                        disabled={busy === m.user_id}
                        onValueChange={(v) => {
                          setBusy(m.user_id);
                          setStaffRole(m.user_id, v as "admin" | "reception").then((r) => { setBusy(null); if (r.ok) toast.success(`${label}: ${r.message}`); else toast.error(r.message); });
                        }}
                      >
                        <SelectTrigger aria-label={`Role for ${label}`} className="h-9 w-36 bg-card"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="reception">Reception</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </td>
                  <td data-label="Added" className="rt-show hidden px-3 py-3 text-muted-foreground md:table-cell">{formatStampIST(m.created_at)}</td>
                  <td className="rt-end px-4 py-3 text-right">
                    {self ? null : (
                      <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/5 hover:text-destructive" disabled={!canManage} onClick={() => setRemoving(m)}>
                        <Trash2 /> Remove
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Reception</span> can run the front desk and see reports.{" "}
        <span className="font-medium text-foreground">Admin</span> can also change doctors, schedules, holidays, settings and staff.
      </p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add staff</DialogTitle>
            <DialogDescription>They sign in with this email and the temporary password, then change it from their account menu.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              start(async () => {
                const res = await addStaff({ email, full_name: name, role, password });
                if (!res.ok) return setError(res.message);
                toast.success(res.message, { duration: 8000 });
                setOpen(false);
              });
            }}
          >
            <Field id="sname" label="Full name"><Input id="sname" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required /></Field>
            <Field id="semail" label="Email"><Input id="semail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required /></Field>
            <Field id="srole" label="Role">
              <Select value={role} onValueChange={(v) => setRole(v as "admin" | "reception")}>
                <SelectTrigger id="srole" className="h-10 w-full bg-card"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="reception">Reception</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="spass" label="Temporary password" hint="Share it with them in person or by phone, not by email.">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input id="spass" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required className="pr-10 font-mono" />
                  <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground" aria-label={show ? "Hide password" : "Show password"}>
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <Button type="button" variant="outline" size="icon" onClick={() => setPassword(tempPassword())} aria-label="New random password"><RefreshCw /></Button>
              </div>
            </Field>
            <FormMessage error={error} />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <UserPlus />} Create login</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.full_name || removing?.email}?</AlertDialogTitle>
            <AlertDialogDescription>Their login is deleted and they can no longer sign in. Appointments they handled keep their history. This can&apos;t be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep access</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => removing && removeStaff(removing.user_id).then((r) => (r.ok ? toast.success(r.message) : toast.error(r.message)))}
            >
              Remove access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
