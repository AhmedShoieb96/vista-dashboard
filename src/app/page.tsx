"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Trip, FeatureDefinition } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { TripsIcon, UsersIcon, GuidesIcon, FlagIcon, ChevronLeftIcon, PlusIcon } from "@/components/icons";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader, Skeleton } from "@/components/ui";
import { tripStatus } from "@/lib/labels";
import { formatDate, formatNumber } from "@/lib/format";

interface Stats {
  users?: number;
  trips?: number;
  pendingGuides?: number;
  pendingReports?: number;
}

function StatTile({
  label,
  value,
  href,
  icon,
  loading,
  highlight,
}: {
  label: string;
  value?: number;
  href: string;
  icon: React.ReactNode;
  loading: boolean;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className="group rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-zinc-300 hover:shadow-sm"
    >
      <div className="flex items-center justify-between text-[13px] text-zinc-500">
        <span>{label}</span>
        <span className="text-zinc-400 transition-colors group-hover:text-zinc-600 [&_svg]:size-4">{icon}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        {loading ? (
          <Skeleton className="h-7 w-14" />
        ) : (
          <span className="text-2xl font-semibold tabular-nums text-zinc-900">{formatNumber(value ?? 0)}</span>
        )}
        {!loading && highlight && (value ?? 0) > 0 && <span className="size-2 rounded-full bg-brand-500" />}
      </div>
    </Link>
  );
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [features, setFeatures] = useState<FeatureDefinition[]>([]);
  const [stats, setStats] = useState<Stats>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    const [tripsData, usersData, guidesData, reportsData, featuresData] = await Promise.all([
      api.getTrips().catch(() => [] as Trip[]),
      api.getUsers({ page: 1 }).catch(() => null),
      api.getTourGuides({ status: "pending", page: 1 }).catch(() => null),
      api.getModerationReports({ status: "pending" }).catch(() => null),
      api.getFeatures().catch(() => [] as FeatureDefinition[]),
    ]);
    setTrips(tripsData || []);
    setFeatures(featuresData || []);
    setStats({
      users: usersData?.meta?.total,
      trips: tripsData?.length,
      pendingGuides: guidesData?.meta?.total ?? guidesData?.data?.length,
      pendingReports: reportsData && !reportsData.error ? reportsData.total ?? reportsData.items.length : undefined,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(loadData, 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const firstName = user?.name?.split(" ")[0];
  const attention = [
    { count: stats.pendingGuides ?? 0, label: "طلب مرشد بانتظار المراجعة", href: "/tour-guides" },
    { count: stats.pendingReports ?? 0, label: "بلاغ جديد على المحتوى", href: "/moderation" },
  ].filter((a) => a.count > 0);

  return (
    <>
      <PageHeader
        title={firstName ? `أهلاً، ${firstName}` : "نظرة عامة"}
        description="ملخص سريع لحالة المنصة."
        actions={
          <ButtonLink href="/trips" variant="primary" icon={<PlusIcon />}>
            رحلة جديدة
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="المستخدمون" value={stats.users} href="/users" icon={<UsersIcon />} loading={loading} />
        <StatTile label="الرحلات" value={stats.trips} href="/trips" icon={<TripsIcon />} loading={loading} />
        <StatTile
          label="مرشدون بانتظار المراجعة"
          value={stats.pendingGuides}
          href="/tour-guides"
          icon={<GuidesIcon />}
          loading={loading}
          highlight
        />
        <StatTile
          label="بلاغات جديدة"
          value={stats.pendingReports}
          href="/moderation"
          icon={<FlagIcon />}
          loading={loading}
          highlight
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="أحدث الرحلات"
            actions={
              <Link href="/trips" className="inline-flex items-center gap-0.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900">
                عرض الكل
                <ChevronLeftIcon className="size-4" />
              </Link>
            }
          />
          {loading ? (
            <div className="space-y-4 p-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                  <Skeleton className="h-5 w-14" />
                </div>
              ))}
            </div>
          ) : trips.length === 0 ? (
            <EmptyState
              icon={<TripsIcon />}
              title="لا توجد رحلات بعد"
              description="أنشئ أول رحلة لتبدأ في إضافة المجموعات والجداول."
              action={
                <ButtonLink href="/trips" variant="primary" size="sm" icon={<PlusIcon />}>
                  رحلة جديدة
                </ButtonLink>
              }
            />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {trips.slice(0, 6).map((trip) => {
                const st = tripStatus(trip.status);
                return (
                  <li key={trip.public_id}>
                    <Link
                      href={`/groups?trip_id=${trip.public_id}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-zinc-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-zinc-900">{trip.title}</div>
                        <div className="mt-0.5 truncate text-[13px] text-zinc-500">
                          <bdi>
                            {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
                          </bdi>
                          {trip.cities?.length ? (
                            <>
                              {" · "}
                              <bdi>{trip.cities.map((c) => c.name).join("، ")}</bdi>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <Badge tone={st.tone} dot>
                        {st.label}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="يحتاج انتباهك" />
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : attention.length === 0 ? (
              <p className="px-5 py-6 text-sm text-zinc-500">لا يوجد شيء معلق حالياً.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {attention.map((a) => (
                  <li key={a.href}>
                    <Link href={a.href} className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-zinc-50">
                      <span className="text-zinc-700">
                        <span className="font-semibold tabular-nums text-zinc-900">{a.count}</span> {a.label}
                      </span>
                      <ChevronLeftIcon className="size-4 text-zinc-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="حدود الاستخدام اليومية"
              actions={
                <Link href="/features" className="text-[13px] font-medium text-zinc-500 hover:text-zinc-900">
                  إدارة
                </Link>
              }
            />
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : features.length === 0 ? (
              <p className="px-5 py-6 text-sm text-zinc-500">لا توجد بيانات.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {features.slice(0, 6).map((f) => (
                  <li key={f.key} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                    <span className="truncate text-zinc-700">{f.name}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">
                      {!f.enabled ? "معطلة" : f.unlimited || f.default_daily_limit === null ? "غير محدود" : `${f.default_daily_limit} / يوم`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
