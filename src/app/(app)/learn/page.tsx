import type { Metadata } from "next";
import { getSummaries, getWorlds } from "@/content/summaries";
import { LearnView } from "./LearnView";

export const metadata: Metadata = { title: "Lernen" };

export default function LearnPage() {
  return <LearnView lessons={getSummaries()} worlds={getWorlds()} />;
}
