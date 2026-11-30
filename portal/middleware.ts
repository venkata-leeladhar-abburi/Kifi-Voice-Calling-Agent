import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Everything except Next.js internals, static files, and the public share-preview assets (icons, manifest and
  // the link-preview image must load for WhatsApp, LinkedIn and other crawlers without a login).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|opengraph-image|twitter-image|apple-icon|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
