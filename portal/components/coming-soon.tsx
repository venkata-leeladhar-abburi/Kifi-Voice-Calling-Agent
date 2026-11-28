import { Hammer } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

export function ComingSoon({ title, description, phase, features }: { title: string; description: string; phase: number; features: string[] }) {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={title} description={description} />
      <Card>
        <CardContent className="flex flex-col gap-5 py-2 sm:flex-row sm:items-start">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <Hammer className="size-5" />
          </span>
          <div className="grid gap-3">
            <p className="font-medium">
              This page arrives in Phase {phase}.
            </p>
            <ul className="grid gap-1.5 text-sm text-muted-foreground">
              {features.map((f) => (
                <li key={f} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
