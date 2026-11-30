import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

// Portal face: closest free match to the approved dashboard design's lettering
const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"], display: "swap" });

// Absolute links for the share preview. Vercel sets VERCEL_PROJECT_PRODUCTION_URL on every build; a custom domain can
// be pinned with NEXT_PUBLIC_SITE_URL.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const TITLE = "Kifi Staff Portal";
const DESCRIPTION = "Appointments, doctor schedules and every call Asha answers, in one place. For Kifi Multispeciality Hospital staff.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s · ${TITLE}` },
  description: DESCRIPTION,
  applicationName: TITLE,
  // Staff-only: stay out of search results. Link previews (WhatsApp, LinkedIn, X, Slack) still work.
  robots: { index: false, follow: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: TITLE,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  appleWebApp: { capable: true, title: "Kifi Staff", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#eaeaea" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className={`${urbanist.variable} font-sans antialiased`}>
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <Toaster theme="light" position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
