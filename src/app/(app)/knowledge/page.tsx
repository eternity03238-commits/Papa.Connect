import type { Metadata } from "next";
import { getKnowledge } from "./data";
import { KnowledgeView } from "./KnowledgeView";

export const metadata: Metadata = { title: "Wissen" };

export default function KnowledgePage() {
  const k = getKnowledge();
  return <KnowledgeView lessons={k.lessons} sources={k.sources} worlds={k.worlds} />;
}
