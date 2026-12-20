import type { Metadata } from "next";
import { loadContent } from "@/content/load";
import { QuickCoach } from "../QuickCoach";

export const metadata: Metadata = { title: "Nach einem Gespräch" };

export default function CallAfterPage() {
  return (
    <QuickCoach
      phase="after"
      cards={loadContent().science.quick.filter((c) => c.phase === "after")}
    />
  );
}
