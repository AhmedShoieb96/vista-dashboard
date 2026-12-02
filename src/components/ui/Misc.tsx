"use client";

import React, { useState } from "react";
import { cn } from "@/lib/cn";
import { initials, shortId } from "@/lib/format";
import { CheckIcon, CopyIcon, ChevronLeftIcon, ChevronRightIcon } from "@/components/icons";

/** Monospace identifier with an inline copy affordance. */
export function IdText({ value, full, className }: { value?: string | null; full?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="text-zinc-400">—</span>;
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? "تم النسخ" : `نسخ ${value}`}
      className={cn(
        "group inline-flex max-w-full cursor-pointer items-center gap-1 rounded font-mono text-xs text-zinc-500 transition-colors hover:text-zinc-900",
        className
      )}
    >
      <span className="ltr truncate">{full ? value : shortId(value, 10)}</span>
      {copied ? (
        <CheckIcon className="size-3 shrink-0 text-emerald-600" />
      ) : (
        <CopyIcon className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
      )}
    </button>
  );
}

const avatarTones = [
  "bg-brand-100 text-brand-800",
  "bg-sky-100 text-sky-800",
  "bg-emerald-100 text-emerald-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-zinc-200 text-zinc-700",
];

export function Avatar({ name, seed, size = "md" }: { name?: string | null; seed?: string; size?: "sm" | "md" | "lg" }) {
  const key = seed || name || "";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        avatarTones[h % avatarTones.length],
        size === "sm" ? "size-7 text-xs" : size === "lg" ? "size-12 text-base" : "size-9 text-sm"
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Pagination({
  page,
  lastPage,
  total,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
}: {
  page?: number;
  lastPage?: number;
  total?: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  if (!hasPrev && !hasNext) return null;
  return (
    <div className="flex items-center justify-between gap-4 border-t border-zinc-100 px-4 py-3 text-[13px] text-zinc-500">
      <span className="tabular-nums">
        {page && lastPage ? `صفحة ${page} من ${lastPage}` : ""}
        {typeof total === "number" ? `${page && lastPage ? " · " : ""}${total} نتيجة` : ""}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={!hasPrev}
          onClick={onPrev}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRightIcon className="size-4" />
          السابق
        </button>
        <button
          type="button"
          disabled={!hasNext}
          onClick={onNext}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:pointer-events-none disabled:opacity-40"
        >
          التالي
          <ChevronLeftIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Filter/toolbar row that sits on top of a list card. */
export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 border-b border-zinc-100 p-3 sm:flex-row sm:items-center sm:justify-between", className)}>
      {children}
    </div>
  );
}

export function Notice({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "warning" | "danger" | "info";
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "bg-zinc-50 text-zinc-700 border-zinc-200",
    warning: "bg-amber-50 text-amber-900 border-amber-200",
    danger: "bg-red-50 text-red-800 border-red-200",
    info: "bg-sky-50 text-sky-900 border-sky-200",
  };
  return (
    <div className={cn("rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed", tones[tone], className)}>{children}</div>
  );
}
