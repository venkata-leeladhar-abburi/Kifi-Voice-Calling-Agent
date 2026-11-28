"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthCard, FormError } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== String(form.get("confirm"))) return setError("The two passwords don't match.");

    setPending(true);
    setError(null);
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setPending(false);
      return setError(/different from the old/i.test(error.message) ? "Choose a password you haven't used before." : error.message);
    }
    toast.success("Password updated");
    router.replace("/");
    router.refresh();
  }

  return (
    <AuthCard title="Set a new password" description="At least 8 characters.">
      <form onSubmit={onSubmit} className="grid gap-5">
        <FormError message={error} />
        <div className="grid gap-2">
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} autoFocus />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="confirm">Type it again</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
        </div>
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Loader2 className="animate-spin" /> : null}
          Save password
        </Button>
      </form>
    </AuthCard>
  );
}
