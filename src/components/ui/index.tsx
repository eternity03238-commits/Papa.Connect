"use client";

import Link from "next/link";
import { ILLUSTRATIONS, type IllustrationName } from "./illustrations";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import s from "./ui.module.css";

/* ------------------------------------------------------------------ Button */

type Variant = "primary" | "secondary" | "ghost" | "onNight";

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  variant?: Variant;
  block?: boolean;
  loading?: boolean;
  /** Disabled buttons stay focusable and explain why (component spec: "disabled mit Begründung"). */
  disabledReason?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", block, loading, disabledReason, className, children, onClick, ...rest },
  ref,
) {
  const disabled = Boolean(disabledReason) || loading;
  const reasonId = useId();
  return (
    <>
      <button
        ref={ref}
        type="button"
        {...rest}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        aria-describedby={disabledReason ? reasonId : rest["aria-describedby"]}
        className={[s.button, s[variant], block && s.block, className].filter(Boolean).join(" ")}
        onClick={(e) => {
          if (disabled) {
            e.preventDefault();
            return;
          }
          onClick?.(e);
        }}
      >
        {loading && <span className={s.spinner} aria-hidden />}
        {children}
      </button>
      {disabledReason && (
        <span id={reasonId} className="visually-hidden">
          {disabledReason}
        </span>
      )}
    </>
  );
});

export function ButtonLink({
  href,
  variant = "primary",
  block,
  children,
  className,
}: {
  href: string;
  variant?: Variant;
  block?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={[s.button, s[variant], block && s.block, className].filter(Boolean).join(" ")}
    >
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------ ProgressRing */

export function ProgressRing({
  value,
  max,
  size = 56,
  stroke = 6,
  label,
  children,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <span className={s.ring} role="img" aria-label={label} style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden>
        <circle
          className={s.ringTrack}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
        />
        <circle
          className={s.ringValue}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
        />
      </svg>
      {children && (
        <span className={s.ringLabel} aria-hidden>
          {children}
        </span>
      )}
    </span>
  );
}

/* ---------------------------------------------------------- Notice & Chip */

export function Notice({
  children,
  icon = "info",
}: {
  children: ReactNode;
  icon?: "info" | "device";
}) {
  return (
    <p className={s.notice}>
      {icon === "device" ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="4" y="1.5" width="8" height="13" rx="2" />
          <path d="M7 12h2" />
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="8" cy="8" r="6.5" />
          <path d="M8 7v4M8 4.8v.2" strokeLinecap="round" />
        </svg>
      )}
      <span>{children}</span>
    </p>
  );
}

export function Chip({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "accent" | "draft";
}) {
  const cls = tone === "accent" ? s.chipAccent : tone === "draft" ? s.chipDraft : "";
  return <span className={`${s.chip} ${cls}`}>{children}</span>;
}

export function DraftChip() {
  return <Chip tone="draft">Entwurf, noch nicht fachlich geprüft</Chip>;
}

/* ------------------------------------------------------------------- Toast */

interface ToastItem {
  id: number;
  text: string;
  xp?: number;
}
const ToastContext = createContext<(t: Omit<ToastItem, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((t: Omit<ToastItem, "id">) => {
    const id = Date.now() + Math.random();
    setItems((list) => [...list.slice(-2), { ...t, id }]);
    // 2 s, non-blocking (PRODUCT.md §3 Bewegungsregeln)
    setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 2000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className={s.toastRegion} role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={s.toast}>
            {t.xp ? <span className={s.toastXp}>+{t.xp} XP</span> : null}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);

/* ------------------------------------------------------------------ Dialog */

export function Dialog({
  open,
  onClose,
  title,
  children,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const returnTo = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      d.showModal(); // native modal: focus trap + Escape
    } else if (!open && d.open) {
      d.close();
      returnTo.current?.focus();
    }
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={s.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={onClose}
    >
      <div className={s.dialogBody}>
        <h2 id={titleId}>{title}</h2>
        {children}
        <div className={s.dialogActions}>{actions}</div>
      </div>
    </dialog>
  );
}

/* -------------------------------------------------------------- EmptyState */

export function EmptyState({
  title,
  children,
  action,
  art,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  /** A06 illustration; decorative */
  art?: IllustrationName;
}) {
  return (
    <div className={s.empty}>
      {art ? (
        <div className={s.emptyArt} dangerouslySetInnerHTML={{ __html: ILLUSTRATIONS[art] }} />
      ) : (
        <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden>
          <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="1.5" opacity="0.35" />
          <path d="M20 8l4 12-4 12-4-12z" fill="currentColor" opacity="0.85" />
          <circle cx="20" cy="20" r="2.2" fill="var(--background)" />
        </svg>
      )}
      <h2 className={s.emptyTitle}>{title}</h2>
      <div className="muted">{children}</div>
      {action}
    </div>
  );
}
