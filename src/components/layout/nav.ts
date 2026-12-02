import type React from "react";
import {
  DashboardIcon,
  TripsIcon,
  GroupsIcon,
  ScheduleIcon,
  UsersIcon,
  GuidesIcon,
  FeaturesIcon,
  SystemIcon,
  ReelsIcon,
  FlagIcon,
} from "@/components/icons";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const NAV: NavSection[] = [
  { items: [{ href: "/", label: "نظرة عامة", icon: DashboardIcon }] },
  {
    title: "الرحلات",
    items: [
      { href: "/trips", label: "الرحلات", icon: TripsIcon },
      { href: "/groups", label: "المجموعات", icon: GroupsIcon },
      { href: "/schedules", label: "جداول الأنشطة", icon: ScheduleIcon },
    ],
  },
  {
    title: "الأشخاص",
    items: [
      { href: "/users", label: "المستخدمون", icon: UsersIcon },
      { href: "/tour-guides", label: "المرشدون", icon: GuidesIcon },
    ],
  },
  {
    title: "المحتوى",
    items: [
      { href: "/reels", label: "الريلز", icon: ReelsIcon },
      { href: "/moderation", label: "البلاغات", icon: FlagIcon },
    ],
  },
  {
    title: "النظام",
    items: [
      { href: "/features", label: "حدود الاستخدام", icon: FeaturesIcon },
      { href: "/system", label: "حالة النظام", icon: SystemIcon },
    ],
  },
];

export function findNav(pathname: string): { section?: string; item?: NavItem } {
  for (const s of NAV) {
    const item = s.items.find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)));
    if (item) return { section: s.title, item };
  }
  return {};
}
