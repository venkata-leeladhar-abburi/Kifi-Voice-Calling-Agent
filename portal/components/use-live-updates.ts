"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { TZ, dateAtNoonIST, formatClock } from "@/lib/time";

export type LiveStatus = "connecting" | "live" | "offline";

type NewAppointment = {
  id: string;
  patient_name: string;
  doctor_id: string;
  appt_date: string;
  start_time: string;
  source: string;
};

/**
 * Listens to Supabase Realtime for appointment and call changes (needs 005_portal.sql).
 * Any change refreshes the page data; a new booking by Asha shows a toast and highlights the row.
 * Realtime respects RLS, so only signed-in staff receive events.
 */
export function useLiveUpdates({ today, doctorNames }: { today: string; doctorNames: Map<string, string> }) {
  const router = useRouter();
  const [status, setStatus] = useState<LiveStatus>("connecting");
  const [highlighted, setHighlighted] = useState<Set<string>>(new Set());
  const names = useRef(doctorNames);
  names.current = doctorNames;

  useEffect(() => {
    const supabase = createClient();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    // Several changes often arrive together (booking + slot update); refresh once.
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => router.refresh(), 300);
    };

    const highlight = (id: string) => {
      setHighlighted((s) => new Set(s).add(id));
      setTimeout(() => setHighlighted((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      }), 8000);
    };

    const announce = async (a: NewAppointment) => {
      let doctor = names.current.get(a.doctor_id);
      if (!doctor) {
        const { data } = await supabase.from("doctors").select("full_name").eq("id", a.doctor_id).maybeSingle();
        doctor = data?.full_name ?? "a doctor";
      }
      const when = a.appt_date === today
        ? formatClock(a.start_time)
        : `${formatClock(a.start_time)} on ${formatInTimeZone(dateAtNoonIST(a.appt_date), TZ, "EEE, d MMM")}`;
      toast(`New booking by Asha`, {
        description: `${a.patient_name} with ${doctor} at ${when}`,
        duration: 10_000,
        action: { label: "View", onClick: () => router.push(`/appointments/${a.id}`) },
      });
    };

    const channel = supabase.channel("kifi-today-live");
    channel
      .on("postgres_changes", { event: "*", schema: "public", table: "appointments" }, (payload) => {
        scheduleRefresh();
        if (payload.eventType !== "INSERT") return;
        const a = payload.new as NewAppointment;
        if (a.appt_date === today) highlight(a.id);
        if (a.source === "voice_agent") void announce(a);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_logs" }, scheduleRefresh);

    // Give Realtime the signed-in user's token so RLS lets staff events through.
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
      channel.subscribe((s) => {
        if (s === "SUBSCRIBED") setStatus("live");
        else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") setStatus("offline");
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [router, today]);

  return { status, highlighted };
}
