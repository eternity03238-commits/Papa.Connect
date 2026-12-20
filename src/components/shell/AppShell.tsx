"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand/Brand";
import { ImportDialog } from "./ImportDialog";
import { CodeInviteDialog } from "@/components/codesync/CodeSyncPanel";
import { useToast } from "@/components/ui";
import { useLearning } from "@/lib/progress/LearningProvider";
import s from "./shell.module.css";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  match: RegExp;
  unavailable?: string;
};

const icon = (d: string) => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d={d} />
  </svg>
);

const NAV: NavItem[] = [
  {
    href: "/today",
    label: "Heute",
    match: /^\/(today|review)/,
    icon: icon(
      "M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z",
    ),
  },
  {
    href: "/learn",
    label: "Lernen",
    match: /^\/(learn|lesson)/,
    icon: icon("M3 18c4-6 14-6 18 0M12 4l3 8-3 8-3-8z"),
  },
  {
    href: "/studio",
    label: "Labor",
    match: /^\/studio/,
    unavailable: "Das Gesprächslabor kommt mit Meilenstein M2.",
    icon: icon("M4 5h11a3 3 0 013 3v4a3 3 0 01-3 3H9l-4 4v-4.2A3 3 0 014 12V8a3 3 0 013-3M20 9v6"),
  },
  {
    href: "/call",
    label: "Anruf",
    match: /^\/call/,
    unavailable: "Der 60-Sekunden-Anrufcheck kommt mit Meilenstein M2.",
    icon: icon(
      "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a1 1 0 01-1 1A16 16 0 014 5a1 1 0 011-1z",
    ),
  },
  {
    href: "/settings",
    label: "Ich",
    match: /^\/(settings|privacy)/,
    icon: icon("M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"),
  },
];

/** Moves focus to the page title after client-side navigation (a11y spec). */
function RouteFocus() {
  const pathname = usePathname();
  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>("main h1");
    if (h1) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
  }, [pathname]);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const toast = useToast();
  const { xpTotal, ready } = useLearning();

  return (
    <div className={s.shell}>
      <a href="#main" className={s.skip}>
        Zum Inhalt springen
      </a>
      <RouteFocus />
      <ImportDialog />
      <CodeInviteDialog />
      <header className={s.header}>
        <Link href="/today" className={s.brand} aria-label="Papa Connect, zur Startseite Heute">
          <BrandLogo width={136} title="Papa Connect" />
        </Link>
        <Link href="/sos" className={s.help} aria-label="Hilfe und Notruf">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v6M12 16.5v.5" strokeLinecap="round" />
          </svg>
          <span>Hilfe</span>
        </Link>
        <span className={s.xp} aria-live="off">
          <span className="visually-hidden">Erfahrungspunkte:</span>
          <span data-testid="xp-total">{ready ? xpTotal : "–"}</span> XP
        </span>
      </header>
      <nav className={s.nav} aria-label="Hauptnavigation">
        <ul>
          {NAV.map((item) => {
            const active = item.match.test(pathname);
            return (
              <li key={item.href}>
                {item.unavailable ? (
                  <button
                    type="button"
                    className={s.navItem}
                    aria-disabled="true"
                    aria-describedby={`nav-why-${item.label}`}
                    onClick={() => toast({ text: item.unavailable! })}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    <span id={`nav-why-${item.label}`} className="visually-hidden">
                      {item.unavailable}
                    </span>
                  </button>
                ) : (
                  <Link
                    href={item.href}
                    className={s.navItem}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <main id="main" className={s.main}>
        {children}
      </main>
    </div>
  );
}
