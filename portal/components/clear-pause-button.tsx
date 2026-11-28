"use client";

import { useTransition } from "react";
import { Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { clearBookingPause } from "@/app/actions/patients";
import { Button } from "@/components/ui/button";

export function ClearPauseButton({ patientId }: { patientId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await clearBookingPause(patientId);
          if (res.ok) toast.success(res.message);
          else toast.error(res.message);
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <PlayCircle />} Re-enable phone booking
    </Button>
  );
}
