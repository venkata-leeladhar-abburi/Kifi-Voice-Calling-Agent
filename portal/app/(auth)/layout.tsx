import { BrandMark } from "@/components/brand-mark";
import { HOSPITAL_NAME, PORTAL_NAME } from "@/lib/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3">
            <BrandMark className="size-10" />
            <div className="leading-tight">
              <p className="font-semibold text-foreground">{HOSPITAL_NAME}</p>
              <p className="text-sm text-muted-foreground">{PORTAL_NAME}</p>
            </div>
          </div>
          {children}
        </div>
      </main>
      <footer className="px-4 pb-6 text-center text-xs text-muted-foreground">
        For hospital staff only. Ask your admin for an account.
      </footer>
    </div>
  );
}
