import type { Metadata } from "next";
import { AuthCard } from "@/components/auth-card";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <AuthCard title="Sign in" description="Use the email and password your admin gave you.">
      <LoginForm next={safeNext(next)} linkError={error === "link"} />
    </AuthCard>
  );
}
