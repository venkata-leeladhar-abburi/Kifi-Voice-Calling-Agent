import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { AuthCard } from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/staff";

export const metadata: Metadata = { title: "No access" };

export default async function NoAccessPage() {
  const session = await getSession();
  if (session.status === "signed_out") redirect("/login");
  if (session.status === "staff") redirect("/");

  return (
    <AuthCard title="No access yet">
      <div className="grid gap-5">
        <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <ShieldAlert className="mt-0.5 size-5 shrink-0" />
          <p>
            You&apos;re signed in as <span className="font-medium">{session.email}</span>, but this account isn&apos;t set up
            as hospital staff. Ask your admin to add you.
          </p>
        </div>
        {session.error ? (
          <p className="rounded-lg border bg-muted px-3 py-2 font-mono text-xs break-words text-muted-foreground">
            Database said: {session.error}
          </p>
        ) : null}
        <form action={signOut}>
          <Button type="submit" variant="outline" size="lg" className="w-full">
            Sign out
          </Button>
        </form>
      </div>
    </AuthCard>
  );
}
