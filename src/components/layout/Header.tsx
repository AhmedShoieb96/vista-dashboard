"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuIcon } from "@/components/icons";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { findNav } from "./nav";

interface HeaderProps {
  onToggleMobile: () => void;
}

type Health = { ok: boolean | null; ms: number };

export function Header({ onToggleMobile }: HeaderProps) {
  const pathname = usePathname();
  const [health, setHealth] = useState<Health>({ ok: null, ms: 0 });

  const check = useCallback(async () => {
    const res = await api.checkHealth();
    setHealth({ ok: res.ok, ms: res.responseTimeMs });
  }, []);

  useEffect(() => {
    const first = window.setTimeout(check, 0);
    const interval = window.setInterval(check, 60000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [check]);

  const { section, item } = findNav(pathname);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-zinc-200 bg-white/85 px-4 backdrop-blur-md lg:px-8">
      <div className="flex min-w-0 items-center gap-2">
        <button
          onClick={onToggleMobile}
          aria-label="فتح القائمة"
          className="-ms-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 lg:hidden"
        >
          <MenuIcon className="size-5" />
        </button>
        <nav aria-label="مسار الصفحة" className="flex min-w-0 items-center gap-1.5 text-sm">
          {section && (
            <>
              <span className="hidden text-zinc-400 sm:inline">{section}</span>
              <span className="hidden text-zinc-300 sm:inline">/</span>
            </>
          )}
          <span className="truncate font-medium text-zinc-900">{item?.label || "لوحة التحكم"}</span>
        </nav>
      </div>

      <Link
        href="/system"
        title={health.ok === null ? "جاري الفحص" : health.ok ? `الخادم متصل · ${health.ms}ms` : "الخادم غير متاح"}
        className="inline-flex h-8 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
      >
        <span
          className={cn(
            "size-2 rounded-full",
            health.ok === null ? "bg-zinc-300" : health.ok ? "bg-emerald-500" : "bg-red-500"
          )}
        />
        Staging
      </Link>
    </header>
  );
}
