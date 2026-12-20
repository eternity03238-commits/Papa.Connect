import type { Metadata } from "next";
import { loadContent } from "@/content/load";
import { QuickCoach } from "./QuickCoach";

export const metadata: Metadata = { title: "Vor einem Gespräch" };

export default function CallPage() {
  return (
    <QuickCoach
      phase="before"
      cards={loadContent().science.quick.filter((c) => c.phase === "before")}
    />
  );
}
