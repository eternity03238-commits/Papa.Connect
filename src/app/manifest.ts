import type { MetadataRoute } from "next";

/** PWA manifest (A02). The maskable icon is added once its 80 % safe zone is fixed. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Papa Connect",
    short_name: "Papa Connect",
    description: "Kurze Übungen für erwachsene Bezugspersonen von 10- bis 13-Jährigen.",
    lang: "de",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    background_color: "#F5F7F4",
    theme_color: "#142D39",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
