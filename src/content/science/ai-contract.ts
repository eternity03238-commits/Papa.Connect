import { z } from "zod";
import { SkillDimension } from "../schema";
import { SourceId } from "./schema";

/**
 * S08 server response contract for the future AI coach (M2).
 *
 * NOT wired to any model: the Studio stays disabled until ADR-0003 (server proxy, provider,
 * privacy/security review), C04 and C07 are signed off. This module only fixes the
 * contract so the static fallbacks and tests can be built against it today.
 *
 * Every response is untrusted input: strict schema, allowlisted source ids (max. 2, only
 * those curated for the scene), no free-form extra keys. Anything else becomes a fallback –
 * never fabricated feedback.
 */

/** C04 studio flags (content/safety/de.json → studio.flags), "none" excluded. */
export const SafetyFlag = z.enum(["distress", "risk_to_child", "risk_to_self", "pii"]);

export const FallbackReason = z.enum([
  "timeout",
  "rate_limited",
  "invalid_json",
  "invalid_source",
  "offline",
  "empty_input",
  "disabled",
]);
export type FallbackReason = z.infer<typeof FallbackReason>;

const short = z.string().trim().min(1).max(600);

export const AiFeedback = z
  .object({
    kind: z.literal("feedback"),
    quality: z.enum(["helpful", "partial", "unhelpful", "insufficient_evidence"]),
    observed: short,
    intent_possible: short.nullable(),
    impact_possible: short.nullable(),
    next_step: short,
    alternative: short,
    source_ids: z.array(SourceId).max(2),
    dimensions: z
      .array(
        z
          .object({
            skill_tag: SkillDimension,
            level: z.union([z.literal(0), z.literal(1), z.literal(2), z.null()]),
            reason: short,
          })
          .strict(),
      )
      .max(8),
  })
  .strict();

export const AiResponse = z.discriminatedUnion("kind", [
  AiFeedback,
  z.object({ kind: z.literal("safety"), flag: SafetyFlag }).strict(),
  z.object({ kind: z.literal("fallback"), reason: FallbackReason }).strict(),
]);
export type AiResponse = z.infer<typeof AiResponse>;

/**
 * Parse an untrusted model/proxy payload. Returns a valid response or a fallback; it never
 * throws and never "repairs" content. `allowedSources` are the curated ids for the scene.
 */
export function parseAiResponse(raw: unknown, allowedSources: readonly string[]): AiResponse {
  let value = raw;
  if (typeof raw === "string") {
    try {
      value = JSON.parse(raw);
    } catch {
      return { kind: "fallback", reason: "invalid_json" };
    }
  }
  const parsed = AiResponse.safeParse(value);
  if (!parsed.success) return { kind: "fallback", reason: "invalid_json" };
  const r = parsed.data;
  if (r.kind === "feedback" && r.source_ids.some((id) => !allowedSources.includes(id)))
    return { kind: "fallback", reason: "invalid_source" };
  return r;
}
