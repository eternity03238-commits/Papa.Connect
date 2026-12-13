import type { Lesson } from "@/content/normalize";
import type { Quality } from "@/content/schema";
import s from "./lesson.module.css";

const META: Record<Quality, { label: string; tone: string }> = {
  helpful: { label: "Hilfreich", tone: s.helpful! },
  partial: { label: "Teilweise hilfreich", tone: s.partial! },
  unhelpful: { label: "Kann das Gespräch belasten", tone: s.unhelpful! },
};

/** Shape + text carry the meaning; colour is only a third cue (a11y). */
export function QualityMark({ quality, large }: { quality: Quality; large?: boolean }) {
  const size = large ? 28 : 18;
  return (
    <span className={`${s.mark} ${META[quality].tone}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {quality === "helpful" && (
          <>
            <circle cx="12" cy="12" r="10" />
            <path d="M7.5 12.5l3 3 6-6.5" />
          </>
        )}
        {quality === "partial" && (
          <>
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a10 10 0 010 20z" fill="currentColor" stroke="none" />
          </>
        )}
        {quality === "unhelpful" && (
          <>
            <path d="M12 3l10 18H2z" />
            <path d="M12 10v4.5M12 17.5v.1" />
          </>
        )}
      </svg>
      <span className={large ? s.markLabelLarge : s.markLabel}>{META[quality].label}</span>
    </span>
  );
}

export function FeedbackPanel({
  option,
  objective,
}: {
  option: Lesson["options"][number];
  objective: string;
}) {
  return (
    <div className={`${s.feedback} ${META[option.quality].tone}`} role="status">
      <QualityMark quality={option.quality} large />
      <p className={s.feedbackQuote}>Deine Wahl: „{option.text}“</p>

      {option.intent && option.mayLandAs && (
        <div className={s.split}>
          <div>
            <p className={s.splitLabel}>Mögliche Absicht</p>
            <p>{option.intent}</p>
          </div>
          <div>
            <p className={s.splitLabel}>Was ankommen könnte</p>
            <p>{option.mayLandAs}</p>
          </div>
          <p className={`${s.splitNote} muted small`}>
            Eine mögliche Wirkung, keine Vorhersage. Jedes Kind reagiert anders.
          </p>
        </div>
      )}

      <p className={s.feedbackText}>{option.feedback}</p>

      {!option.feedback.includes(objective) && (
        <p className={s.objective}>
          <strong>Lernziel</strong> {objective}
        </p>
      )}
    </div>
  );
}
