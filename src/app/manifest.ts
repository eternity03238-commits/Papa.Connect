import type { MetadataRoute } from "next";
import { asset } from "@/lib/asset";

export const dynamic = "force-static";

/** PWA manifest (A02). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Papa Connect",
    short_name: "Papa Connect",
    description: "Kurze Übungen für erwachsene Bezugspersonen von 10- bis 13-Jährigen.",
    lang: "de",
    start_url: asset("/today/"),
    scope: asset("/"),
    display: "standalone",
    background_color: "#F5F7F4",
    theme_color: "#142D39",
    icons: [
      { src: asset("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: asset("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: asset("/icons/maskable-512.png"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
