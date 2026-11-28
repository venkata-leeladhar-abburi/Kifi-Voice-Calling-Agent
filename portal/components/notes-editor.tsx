"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveAppointmentNotes } from "@/app/actions/appointments";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function NotesEditor({ id, initial }: { id: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, startTransition] = useTransition();
  const dirty = value.trim() !== saved.trim();

  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await saveAppointmentNotes(id, value);
          if (res.ok) {
            setSaved(value);
            toast.success("Notes saved");
          } else toast.error(res.message);
        });
      }}
    >
      <Label htmlFor="notes" className="sr-only">Notes</Label>
      <Textarea
        id="notes"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={4}
        placeholder="For staff only, e.g. bring old X-rays, needs wheelchair"
        className="bg-card"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{dirty ? "Unsaved changes" : saved ? "Saved" : ""}</span>
        <Button type="submit" size="sm" disabled={!dirty || pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save notes
        </Button>
      </div>
    </form>
  );
}
