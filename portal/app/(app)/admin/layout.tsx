import { requireAdmin } from "@/lib/staff";

// Every page under /admin is for admins only. Reception users are sent back to Today.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
