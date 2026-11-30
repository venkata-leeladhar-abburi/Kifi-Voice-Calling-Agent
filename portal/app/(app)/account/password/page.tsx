import type { Metadata } from "next";
import { KeyRound, ShieldCheck } from "lucide-react";
import { ChangePasswordForm } from "@/components/change-password-form";
import { PageHeader } from "@/components/page-header";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Change password" };

const TIPS = [
  "Use at least 8 characters. A short sentence you remember works well.",
  "Don't reuse the password from your email or phone.",
  "Never share it. Kifi admins will never ask for it.",
];

export default async function ChangePasswordPage() {
  const staff = await requireStaff();
  return (
    <div className="w-full">
      <PageHeader title="Change password" description={`For ${staff.email}`} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <ChangePasswordForm email={staff.email} />
        </div>
        <aside className="asha-surface flex min-h-[320px] flex-col rounded-[20px] p-6 text-white sm:p-8">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <ShieldCheck className="size-6" aria-hidden />
          </span>
          <h2 className="mt-5 text-2xl font-semibold tracking-[-0.02em]">Keep your account safe</h2>
          <ul className="mt-auto grid gap-3 pt-8">
            {TIPS.map((t) => (
              <li key={t} className="flex gap-3 rounded-2xl bg-white/12 p-4 text-base leading-snug ring-1 ring-white/15">
                <KeyRound className="mt-0.5 size-4 shrink-0 text-white/80" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
