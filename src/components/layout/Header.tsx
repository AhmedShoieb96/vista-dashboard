"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MenuIcon, RefreshIcon } from "@/components/icons";
import { api } from "@/lib/api";

interface HeaderProps {
  onToggleMobile: () => void;
}

const pageTitles: Record<string, { ar: string; en: string }> = {
  "/": { ar: "لوحة التحكم الرئيسية", en: "Dashboard Overview" },
  "/trips": { ar: "إدارة الرحلات السياحية", en: "Trips Management" },
  "/groups": { ar: "المجموعات ومجتمع السفر", en: "Groups Management" },
  "/schedules": { ar: "جدول المزارات اليومية", en: "Group Schedules & Itinerary" },
  "/users": { ar: "المستخدمين وإدارة الكوتا", en: "Users & Quota Overrides" },
  "/tour-guides": { ar: "مراجعة المرشدين السياحيين", en: "Tour Guides Review" },
  "/reels": { ar: "إدارة الريلز", en: "Reels Moderation" },
  "/moderation": { ar: "بلاغات المحتوى", en: "Moderation Reports" },
  "/features": { ar: "إدارة حصص الخدمات (Limits)", en: "Feature Quotas Catalog" },
  "/system": { ar: "حالة النظام وأدوات الـ API", en: "System Status & API Explorer" },
};

export function Header({ onToggleMobile }: HeaderProps) {
  const pathname = usePathname();
  const [health, setHealth] = useState<{ status: string; ok: boolean; responseTimeMs: number }>({
    status: "checking",
    ok: true,
    responseTimeMs: 0,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const checkStatus = async () => {
    setIsRefreshing(true);
    const res = await api.checkHealth();
    setHealth(res);
    setIsRefreshing(false);
  };

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const title = pageTitles[pathname] || { ar: "لوحة التحكم", en: "Admin Dashboard" };

  return (
    <header className="sticky top-0 z-20 h-16 w-full bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between shadow-xs">
      {/* Right: Breadcrumbs & mobile trigger (in RTL, starts from right) */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobile}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
          aria-label="Toggle menu"
        >
          <MenuIcon className="w-5 h-5" />
        </button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#FD8504]">
              Vista Hub
            </span>
            <span className="text-slate-300 text-xs">/</span>
            <h1 className="text-sm font-extrabold text-slate-800">
              {title.ar}
            </h1>
          </div>
          <span className="text-[10px] text-slate-400 hidden sm:inline font-medium">
            {title.en}
          </span>
        </div>
      </div>

      {/* Left: Backend Status Badge */}
      <div className="flex items-center gap-3">
        <button
          onClick={checkStatus}
          title="إعادة فحص الاتصال بالخادم"
          className="cursor-pointer flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
        >
          <span className="relative flex h-2 w-2">
            {health.ok ? (
              <>
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </>
            ) : (
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
            )}
          </span>
          <span className="text-[11px] text-slate-700 font-mono">
            Staging API
          </span>
          {health.responseTimeMs > 0 && (
            <span className="text-[10px] text-emerald-600 font-bold font-mono">
              {health.responseTimeMs}ms
            </span>
          )}
          <RefreshIcon
            className={`w-3 h-3 text-slate-400 hover:text-[#FD8504] ${
              isRefreshing ? "animate-spin text-[#FD8504]" : ""
            }`}
          />
        </button>
      </div>
    </header>
  );
}
