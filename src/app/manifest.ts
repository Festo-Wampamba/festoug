import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FESTOUG — Festo Wampamba",
    short_name: "FESTOUG",
    description:
      "Software built around your business — web applications, backend systems, and IT infrastructure from Kampala, Uganda.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0A0B",
    theme_color: "#145C43",
    icons: [
      {
        src: "/brand/logo-app-icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/brand/logo-app-icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/brand/logo-app-icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
