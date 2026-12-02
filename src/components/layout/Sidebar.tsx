"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { VistaLogo } from "@/components/logo/VistaLogo";
import {
  DashboardIcon,
  TripsIcon,
  GroupsIcon,
  ScheduleIcon,
  UsersIcon,
  GuidesIcon,
  FeaturesIcon,
  ReelsIcon,
  FlagIcon,
  SystemIcon,
  LogOutIcon,
  XIcon,
} from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

const navItems = [
  { href: "/", label: "لوحة التحكم", labelEn: "Overview", icon: DashboardIcon },
  { href: "/trips", label: "الرحلات السياحية", labelEn: "Trips", icon: TripsIcon },
  { href: "/groups", label: "المجموعات", labelEn: "Groups", icon: GroupsIcon },
  { href: "/schedules", label: "جدول المزارات", labelEn: "Schedules", icon: ScheduleIcon },
  { href: "/users", label: "المستخدمين والكوتا", labelEn: "Users", icon: UsersIcon },
  { href: "/tour-guides", label: "المرشدين السياحيين", labelEn: "Tour Guides", icon: GuidesIcon },
  { href: "/reels", label: "إدارة الريلز", labelEn: "Reels", icon: ReelsIcon },
  { href: "/moderation", label: "بلاغات المحتوى", labelEn: "Moderation Reports", icon: FlagIcon },
  { href: "/features", label: "إدارة الحصص والـ Limits", labelEn: "Feature Quotas", icon: FeaturesIcon },
  { href: "/system", label: "حالة النظام وتجربة الـ API", labelEn: "System Health", icon: SystemIcon },
];

export function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const content = (
    <div className="flex flex-col h-full bg-white border-l border-slate-200 text-slate-700">
      {/* Brand Header */}
      <div className="p-5 flex items-center justify-between border-b border-slate-100">
        <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center">
          <VistaLogo size="md" showTagline={true} />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
        >
          <XIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          القوائم الرئيسية
        </div>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold text-xs transition-all duration-150 group ${
                isActive
                  ? "bg-[#FD8504] text-white shadow-sm shadow-[#FD8504]/30"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? "text-white" : "text-slate-500 group-hover:text-[#FD8504]"
                  }`}
                />
                <div className="flex flex-col">
                  <span>{item.label}</span>
                  <span className={`text-[9px] ${isActive ? "text-orange-100" : "text-slate-400"}`}>
                    {item.labelEn}
                  </span>
                </div>
              </div>
              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </Link>
          );
        })}
      </div>

      {/* User / Session Profile Footer */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-[#FD8504] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-bold text-slate-800 truncate max-w-[130px]">
                {user?.name || "Staging Admin"}
              </span>
              <span className="text-[10px] text-[#FD8504] font-semibold">
                {user?.roles?.[0] || "Super Admin"}
              </span>
            </div>
          </div>
          <button
            onClick={() => logout()}
            title="تسجيل الخروج / Logout"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOutIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {content}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-72 transform transition-transform duration-200 ease-in-out lg:hidden shadow-2xl ${
          mobileOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {content}
      </div>
    </>
  );
}
