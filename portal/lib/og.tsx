// Shared pieces for the generated icons and the link-preview image (next/og, rendered at build time).

/** Urbanist from Google Fonts as TTF (the image renderer can't read woff2). Null if the network is unavailable. */
export async function loadUrbanist(weight: 500 | 600 | 700, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=Urbanist:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** The lit-sage surface of the Asha card, as CSS the image renderer understands. */
export const ASHA_SURFACE =
  "radial-gradient(circle at 85% 8%, rgba(255,255,255,0.32), rgba(255,255,255,0) 55%), linear-gradient(160deg, #869e68 0%, #6a844f 45%, #5d7744 100%)";

/** White medical cross, drawn at any size. */
export function CrossMark({ size, color = "#ffffff" }: { size: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <path
        d="M15 2h10a2 2 0 0 1 2 2v9h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9v9a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2v-9H4a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2h9V4a2 2 0 0 1 2-2z"
        fill={color}
      />
    </svg>
  );
}
