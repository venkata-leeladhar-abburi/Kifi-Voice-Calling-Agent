"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, MailCheck } from "lucide-react";
import { AuthCard, FormError } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
    });
    setPending(false);
    if (error && !/rate limit/i.test(error.message)) {
      setError(error.message);
      return;
    }
    if (error) {
      setError("Too many requests. Wait a minute and try again.");
      return;
    }
    setSent(true);
  }

  const back = (
    <Link href="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
      <ArrowLeft className="size-4" /> Back to sign in
    </Link>
  );

  if (sent) {
    return (
      <AuthCard title="Check your email">
        <div className="grid gap-5">
          <div className="flex gap-3 rounded-lg bg-accent p-3 text-sm text-accent-foreground">
            <MailCheck className="mt-0.5 size-5 shrink-0" />
            <p>If that email has a staff account, a link to set a new password is on its way. It works once.</p>
          </div>
          {back}
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset your password" description="We'll email you a link to set a new one.">
      <form onSubmit={onSubmit} className="grid gap-5">
        <FormError message={error} />
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
        </div>
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? <Loader2 className="animate-spin" /> : null}
          Send reset link
        </Button>
        {back}
      </form>
    </AuthCard>
  );
}
