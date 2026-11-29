"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { FormError } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

/**
 * Change password while signed in. Supabase may refuse a password change on an older login ("reauthentication
 * needed"), so we first confirm the current password, which also refreshes the login, then save the new one.
 */
export function ChangePasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!current) return setError("Enter your current password.");
    if (next.length < 8) return setError("The new password needs at least 8 characters.");
    if (next !== confirm) return setError("The two new passwords don't match.");
    if (next === current) return setError("Choose a new password that's different from the current one.");

    setPending(true);
    const supabase = createClient();
    const check = await supabase.auth.signInWithPassword({ email, password: current });
    if (check.error) {
      setPending(false);
      return setError(/invalid login credentials/i.test(check.error.message)
        ? "Your current password is wrong."
        : /rate limit|too many/i.test(check.error.message) ? "Too many attempts. Wait a minute and try again." : check.error.message);
    }

    const { error } = await supabase.auth.updateUser({ password: next });
    setPending(false);
    if (error) {
      const code = (error as { code?: string }).code ?? "";
      if (code === "same_password" || /different from the old/i.test(error.message)) return setError("Choose a password you haven't used before.");
      if (code === "weak_password" || /weak|characters/i.test(error.message)) return setError(`That password is too weak: ${error.message}`);
      if (code === "reauthentication_needed") return setError("Please sign out, sign in again, and retry.");
      return setError(error.message);
    }
    toast.success("Password changed. Use the new one next time you sign in.");
    router.replace("/");
    router.refresh();
  }

  const type = show ? "text" : "password";
  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="cur">Current password</Label>
            <Input id="cur" type={type} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoFocus />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="new">New password</Label>
            <Input id="new" type={type} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} minLength={8} required />
            <p className="text-xs text-muted-foreground">At least 8 characters.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="again">New password again</Label>
            <Input id="again" type={type} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} required />
          </div>
          <button type="button" onClick={() => setShow((s) => !s)} className="inline-flex items-center gap-1.5 justify-self-start text-sm text-muted-foreground hover:text-foreground">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {show ? "Hide passwords" : "Show passwords"}
          </button>
          <FormError message={error} />
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? <Loader2 className="animate-spin" /> : <KeyRound />} Change password
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Forgot your current password? Sign out and use{" "}
            <Link href="/forgot-password" className="font-medium text-primary hover:underline">Forgot password</Link> on the sign-in page.
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
