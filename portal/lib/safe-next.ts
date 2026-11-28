/** Only allow redirects to paths inside this site ("/appointments"), never to another site ("//evil.com"). */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
