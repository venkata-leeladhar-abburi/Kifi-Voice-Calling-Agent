import { ImageResponse } from "next/og";
import { ASHA_SURFACE, CrossMark, loadUrbanist } from "@/lib/og";

// The picture WhatsApp, LinkedIn, X, Facebook and Slack show when the portal link is shared. Rendered once at build.
export const alt = "Kifi Staff Portal: appointments, doctors on duty and every call Asha answers, in one place.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#141513";
const MUTED = "#676964";

const T = {
  hospital: "Kifi Multispeciality Hospital",
  portal: "Staff portal",
  headline: "Kifi Staff Portal",
  sub: "Appointments, doctor schedules and every call Asha answers, in one place.",
  chips: ["Bookings", "Doctors on duty", "Call transcripts"],
  card: "Today's Front Desk",
  today: "Today",
  tiles: [
    { label: "Seen", value: "96", color: "#3f7a2a" },
    { label: "To come", value: "20", color: "#c8901a" },
    { label: "Missed", value: "12", color: "#a05ca8" },
  ],
  asha: "Asha Assistant",
  live: "Answering calls",
  bubble: "Moved Mrs. Iyer's cardiology visit to Thursday, 10:30 AM.",
  meta: "Rescheduled · 4:05 PM",
};

export default async function OpenGraphImage() {
  const text = JSON.stringify(T) + "0123456789%·'";
  const [medium, semibold] = await Promise.all([loadUrbanist(500, text), loadUrbanist(600, text)]);
  const fonts = [
    ...(medium ? [{ name: "Urbanist", data: medium, weight: 500 as const, style: "normal" as const }] : []),
    ...(semibold ? [{ name: "Urbanist", data: semibold, weight: 600 as const, style: "normal" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", gap: 40, padding: 56, background: "#eaeaea", fontFamily: "Urbanist", color: INK }}>
        {/* Left: who and what */}
        <div style={{ width: 560, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 68, height: 68, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: ASHA_SURFACE }}>
              <CrossMark size={36} />
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 28, fontWeight: 600 }}>{T.hospital}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: MUTED, marginTop: 2 }}>{T.portal}</div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: -2.5, lineHeight: 1.02 }}>{T.headline}</div>
            <div style={{ fontSize: 30, fontWeight: 500, color: MUTED, marginTop: 20, lineHeight: 1.3 }}>{T.sub}</div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            {T.chips.map((c) => (
              <div key={c} style={{ display: "flex", alignItems: "center", gap: 9, background: "#fafafa", borderRadius: 999, padding: "11px 16px", fontSize: 19, fontWeight: 600, whiteSpace: "nowrap" }}>
                <div style={{ width: 10, height: 10, borderRadius: 999, background: "#5f7a48" }} />
                {c}
              </div>
            ))}
          </div>
        </div>

        {/* Right: a glimpse of the dashboard */}
        <div style={{ flex: 1, position: "relative", display: "flex" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: 488, height: 290, background: "#fafafa", borderRadius: 30, padding: 28, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 27, fontWeight: 600, letterSpacing: -0.5 }}>{T.card}</div>
              <div style={{ display: "flex", fontSize: 17, fontWeight: 500, border: "1.5px solid #e1e1de", background: "#ffffff", borderRadius: 999, padding: "6px 14px" }}>{T.today}</div>
            </div>
            <div style={{ display: "flex", height: 10, borderRadius: 999, background: "#e9e9e7", marginTop: 26, overflow: "hidden" }}>
              <div style={{ width: "45%", height: "100%", background: "#8aa96e" }} />
              <div style={{ width: "30%", height: "100%", background: "#67804d" }} />
            </div>
            <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
              {T.tiles.map((t) => (
                <div key={t.label} style={{ flex: 1, display: "flex", flexDirection: "column", background: "#f1f1f0", borderRadius: 18, padding: "16px 18px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 500, color: MUTED }}>
                    <div style={{ width: 10, height: 10, borderRadius: 999, background: t.color }} />
                    {t.label}
                  </div>
                  <div style={{ fontSize: 44, fontWeight: 600, marginTop: 8, letterSpacing: -1 }}>{t.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              position: "absolute", top: 244, left: 78, width: 410, height: 274, borderRadius: 30, padding: 26,
              display: "flex", flexDirection: "column", justifyContent: "space-between", color: "#ffffff",
              backgroundImage: ASHA_SURFACE, boxShadow: "0 24px 48px -16px rgba(20,21,19,0.35)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 26, fontWeight: 600 }}>{T.asha}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 500, background: "rgba(255,255,255,0.18)", borderRadius: 999, padding: "6px 12px" }}>
                <div style={{ width: 8, height: 8, borderRadius: 999, background: "#c8f0a8" }} />
                {T.live}
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", background: "#ffffff", borderRadius: 20, padding: 18, color: INK }}>
              <div style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.35, color: "#4a4c48" }}>{T.bubble}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 14 }}>
                <div style={{ fontSize: 16, fontWeight: 500, color: MUTED }}>{T.meta}</div>
                <div style={{ width: 44, height: 44, borderRadius: 999, background: "#0d1f08", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M7 17L17 7" />
                    <path d="M8 7h9v9" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
