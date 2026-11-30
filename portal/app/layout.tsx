import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

// Portal face: closest free match to the approved dashboard design's lettering
const urbanist = Urbanist({ variable: "--font-urbanist", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Kifi Staff Portal", template: "%s · Kifi Staff Portal" },
  description: "Appointments, calls and schedules for Kifi Multispeciality Hospital staff.",
  robots: { index: false, follow: false },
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
