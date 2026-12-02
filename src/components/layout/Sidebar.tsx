"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { VistaLogo } from "@/components/logo/VistaLogo";
import { LogOutIcon, XIcon } from "@/components/icons";
import { Avatar } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import { role } from "@/lib/labels";
import { cn } from "@/lib/cn";
import { NAV } from "./nav";

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const handleLogout = async () => {
    const ok = await confirm({ title: "تسجيل الخروج؟", description: "سيتم إنهاء الجلسة الحالية.", confirmLabel: "تسجيل الخروج" });
    if (ok) logout();
  };

  const content = (
    <div className="flex h-full flex-col border-e border-zinc-200 bg-white">
      <div className="flex h-14 items-center justify-between px-4">
        <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center">
          <VistaLogo size="sm" />
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="إغلاق القائمة"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 lg:hidden"
        >
          <XIcon className="size-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {NAV.map((section, si) => (
          <div key={si}>
            {section.title && (
              <div className="mb-1 px-2.5 text-xs font-medium text-zinc-400">{section.title}</div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors duration-150",
                        active
                          ? "bg-zinc-100 font-medium text-zinc-900"
                          : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                      )}
                    >
                      {active && <span className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-brand-500" />}
                      <Icon className={cn("size-4 shrink-0", active ? "text-brand-600" : "text-zinc-400")} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-zinc-100 p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5">
          <Avatar name={user?.name} seed={user?.public_id} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-zinc-900">{user?.name || "مدير"}</div>
            <div className="truncate text-xs text-zinc-500">{user?.roles?.[0] ? role(user.roles[0]).label : user?.email}</div>
          </div>
          <button
            onClick={handleLogout}
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800"
          >
            <LogOutIcon className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="sticky top-0 z-30 hidden h-screen w-60 shrink-0 lg:block">{content}</aside>

      <div
        onClick={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-zinc-950/30 transition-opacity duration-200 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <div
        className={cn(
          "fixed inset-y-0 right-0 z-50 w-64 shadow-xl transition-transform duration-200 ease-out lg:hidden",
          mobileOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        {content}
      </div>
    </>
  );
}
