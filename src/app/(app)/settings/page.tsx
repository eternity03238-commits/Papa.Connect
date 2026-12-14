import type { Metadata } from "next";
import { getSummaries } from "@/content/summaries";
import { SettingsView } from "./SettingsView";

export const metadata: Metadata = { title: "Ich" };

export default function SettingsPage() {
  return <SettingsView lessons={getSummaries()} />;
}
