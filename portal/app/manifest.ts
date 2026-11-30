import type { MetadataRoute } from "next";

// Lets staff add the portal to a phone's home screen with the right name, colours and icon.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kifi Staff Portal",
    short_name: "Kifi Staff",
    description: "Appointments, doctor schedules and every call Asha answers, for Kifi Multispeciality Hospital staff.",
    start_url: "/",
    display: "standalone",
    background_color: "#eaeaea",
    theme_color: "#eaeaea",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
