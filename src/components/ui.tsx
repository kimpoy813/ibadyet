"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/utils";

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <button
        aria-label="Close dialog"
        className="absolute inset-0 bg-pine-950/60 backdrop-blur-[2px] animate-[fadeIn_.15s_ease]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          "relative w-full bg-pine-900 rounded-t-3xl sm:rounded-3xl shadow-2xl shadow-black/50 border border-white/[0.06] max-h-[94vh] overflow-y-auto",
          "animate-[slideUp_.22s_ease]",
          wide ? "sm:max-w-lg" : "sm:max-w-md"
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 pt-4 pb-3 bg-pine-900/95 backdrop-blur border-b border-white/[0.06]">
          <h2 className="text-base font-bold text-ink tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full hover:bg-white/5 text-ink transition-colors"
          >
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ProgressBar({
  pct,
  tone = "auto",
  className,
}: {
  pct: number; // 0-100+
  tone?: "auto" | "lime" | "emerald";
  className?: string;
}) {
  const clamped = Math.min(Math.max(pct, 0), 100);
  const color =
    tone === "lime" || tone === "emerald"
      ? "bg-accent"
      : pct >= 100
        ? "bg-[#E0634F]"
        : pct >= 80
          ? "bg-[#E2A64B]"
          : "bg-accent";
  return (
    <div className={cx("h-2 w-full rounded-full bg-white/10 overflow-hidden", className)}>
      <div
        className={cx("h-full rounded-full transition-all duration-500", color)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function EmptyState({ icon, title, hint, action }: {
  icon: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-3xl border border-dashed border-white/10 bg-white/[0.03]">
      <div className="w-14 h-14 rounded-2xl bg-white/5 text-ink-muted flex items-center justify-center mb-3">
        {icon}
      </div>
      <p className="font-semibold text-ink">{title}</p>
      {hint && <p className="text-sm text-ink-muted mt-1 max-w-xs">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-2.5">
      <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">{title}</h2>
      {action && <div className="text-xs font-semibold">{action}</div>}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx("bg-pine-900 rounded-3xl border border-white/[0.06] shadow-[0_1px_2px_rgba(0,0,0,0.35),0_12px_32px_-16px_rgba(0,0,0,0.5)]", className)}>
      {children}
    </div>
  );
}
