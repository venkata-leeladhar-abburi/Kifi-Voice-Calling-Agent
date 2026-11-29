import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/change-password-form";
import { PageHeader } from "@/components/page-header";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Change password" };

export default async function ChangePasswordPage() {
  const staff = await requireStaff();
  return (
    <div className="mx-auto max-w-md">
      <PageHeader title="Change password" description={`For ${staff.email}`} />
      <ChangePasswordForm email={staff.email} />
    </div>
  );
}
