import type { NextConfig } from "next";

/**
 * Two deployment modes:
 * - default: Node/Vercel build with security headers.
 * - STATIC_EXPORT=1: plain static files (GitHub Pages and similar), optional BASE_PATH such as
 *   "/papa-connect". Without NEXT_PUBLIC_SUPABASE_* the app runs fully on the device (no account).
 */
const staticExport = process.env.STATIC_EXPORT === "1";
const basePath = staticExport ? (process.env.BASE_PATH ?? "").replace(/\/$/, "") : "";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(staticExport
    ? { output: "export", basePath, trailingSlash: true, images: { unoptimized: true } }
    : {
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
};

export default config;
