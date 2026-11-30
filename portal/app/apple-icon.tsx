import { ImageResponse } from "next/og";
import { ASHA_SURFACE, CrossMark } from "@/lib/og";

// Home-screen icon for iPhone/iPad (and apps that show a touch icon in link previews).
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: ASHA_SURFACE }}>
        <CrossMark size={96} />
      </div>
    ),
    size,
  );
}
