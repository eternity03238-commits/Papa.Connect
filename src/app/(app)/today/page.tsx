import type { Metadata } from "next";
import { getSummaries, getWorlds } from "@/content/summaries";
import { TodayView } from "./TodayView";

export const metadata: Metadata = { title: "Heute" };

export default function TodayPage() {
  return <TodayView lessons={getSummaries()} worlds={getWorlds()} />;
}
