import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // exceljs (Excel downloads) uses Node streams; load it as a normal Node package on the server.
  serverExternalPackages: ["exceljs"],
  // Lets a check build go to a separate folder without disturbing a running `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
};

export default nextConfig;
