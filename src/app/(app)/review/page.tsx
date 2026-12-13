import type { Metadata } from "next";
import { getSummaries } from "@/content/summaries";
import { ReviewSession } from "./ReviewSession";

export const metadata: Metadata = { title: "Wiederholen" };

export default function ReviewPage() {
  return <ReviewSession lessons={getSummaries()} />;
}
