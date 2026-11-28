import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Label + control + optional hint, consistently spaced. */
export function Field({ id, label, hint, className, children }: { id: string; label: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function FormMessage({ error }: { error: string | null }) {
  if (!error) return null;
  return <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>;
}

export function KeyMissingBanner({ what }: { what: string }) {
  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-medium">One-time setup needed to {what}</p>
      <ol className="mt-1 list-decimal space-y-0.5 pl-5">
        <li>Supabase → Project Settings → API Keys → copy the <span className="font-medium">secret</span> key (starts with sb_secret_).</li>
        <li>Open <code className="rounded bg-amber-100 px-1">portal/.env.local</code> and paste it after <code className="rounded bg-amber-100 px-1">SUPABASE_SERVICE_ROLE_KEY=</code></li>
        <li>Stop the server (Ctrl+C) and run <code className="rounded bg-amber-100 px-1">npm run dev</code> again.</li>
      </ol>
      <p className="mt-1 text-xs">Never share this key in chat or screenshots. It stays on the server only.</p>
    </div>
  );
}
