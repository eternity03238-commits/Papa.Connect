import type { Metadata, Viewport } from "next";
import { asset } from "@/lib/asset";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { AccountProvider } from "@/lib/auth/AccountProvider";
import { CodeSyncProvider } from "@/lib/codesync/CodeSyncProvider";
import { LearningProvider } from "@/lib/progress/LearningProvider";
import { themeBootScript } from "@/lib/theme/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Papa Connect", template: "%s · Papa Connect" },
  description:
    "Kurze Übungen für erwachsene Bezugspersonen von 10- bis 13-Jährigen. Verbindung statt Kontrolle.",
  robots: { index: false, follow: false },
  icons: {
    icon: [{ url: asset("/icons/favicon.svg"), type: "image/svg+xml" }],
    apple: [{ url: asset("/icons/apple-touch-icon.png"), sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7f4" },
    { media: "(prefers-color-scheme: dark)", color: "#102830" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <LearningProvider>
          <AccountProvider>
            <CodeSyncProvider>
              <ToastProvider>{children}</ToastProvider>
            </CodeSyncProvider>
          </AccountProvider>
        </LearningProvider>
      </body>
    </html>
  );
}
