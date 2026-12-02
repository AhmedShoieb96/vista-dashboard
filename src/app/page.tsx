"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Trip, FeatureDefinition } from "@/types";
import {
  TripsIcon,
  UsersIcon,
  GuidesIcon,
  FeaturesIcon,
  PlusIcon,
  RefreshIcon,
  MapPinIcon,
  ActivityIcon,
  SparklesIcon,
  CheckIcon,
  ChevronLeftIcon,
} from "@/components/icons";
import { useAuth } from "@/contexts/AuthContext";

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [usersCount, setUsersCount] = useState<number>(0);
  const [guidesCount, setGuidesCount] = useState<number>(0);
  const [features, setFeatures] = useState<FeatureDefinition[]>([]);
  const [health, setHealth] = useState<{ status: string; ok: boolean; responseTimeMs: number }>({
    status: "checking",
    ok: true,
    responseTimeMs: 0,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [tripsData, usersData, guidesData, featuresData, healthData] = await Promise.all([
        api.getTrips(),
        api.getUsers({ page: 1 }),
        api.getTourGuides({ page: 1 }),
        api.getFeatures(),
        api.checkHealth(),
      ]);

      setTrips(tripsData || []);
      setUsersCount(usersData?.meta?.total || 0);
      setGuidesCount(guidesData?.meta?.total || 0);
      setFeatures(featuresData || []);
      setHealth(healthData);
    } catch (err) {
      console.error("Dashboard data load error", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 p-6 lg:p-8 shadow-xs">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FD8504] text-xs font-bold">
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>لوحة التحكم المباشرة • Vista Hub China</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-black text-slate-900 tracking-tight">
              أهلاً بك، {user?.name || "مدير النظام"}
            </h1>
            <p className="text-sm text-slate-600 max-w-xl leading-relaxed font-medium">
              منصة إدارة رفيق السفر الذكي في الصين. يمكنك هنا إدارة رحلات السياحة، المجموعات، جداول المزارات، وتحديد كوتا الخدمات لجميع المستخدمين.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/trips"
              className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
              <span>إضافة رحلة جديدة</span>
            </Link>
            <button
              onClick={loadData}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshIcon className={`w-3.5 h-3.5 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
              <span>تحديث البيانات</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Registered Users */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all hover:border-[#FD8504]/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">إجمالي المستخدمين</span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FD8504] flex items-center justify-center">
              <UsersIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{usersCount}</span>
            <span className="text-xs text-emerald-600 font-bold">نشط في Staging</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">حسابات موثقة بالهاتف E.164</p>
        </div>

        {/* Stat 2: Active / Total Trips */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all hover:border-[#FD8504]/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">الرحلات السياحية</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <TripsIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{trips.length}</span>
            <span className="text-xs text-amber-600 font-bold">جولات الصين</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">شانغهاي، قوانغتشو، بكين</p>
        </div>

        {/* Stat 3: Tour Guides */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all hover:border-[#FD8504]/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">المرشدين السياحيين</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <GuidesIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{guidesCount}</span>
            <span className="text-xs text-blue-600 font-bold">مرشد معتمد</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">إمكانية المراجعة والاعتماد</p>
        </div>

        {/* Stat 4: Quota & Services */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs transition-all hover:border-[#FD8504]/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">خدمات الـ API المراقبة</span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <FeaturesIcon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900">{features.length || 10}</span>
            <span className="text-xs text-purple-600 font-bold">خدمة نشطة</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1 font-medium">ترجمة، خرائط، وتراخيص شات</p>
        </div>
      </div>

      {/* Main Grid: Trips Section + Backend Health Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Trips & Groups Overview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <TripsIcon className="w-4 h-4 text-[#FD8504]" />
                  <span>الرحلات المجدولة والجولات القادمة</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 font-medium">
                  إدارة الجولات السياحية في مختلف المدن الصينية
                </p>
              </div>
              <Link
                href="/trips"
                className="text-xs text-[#FD8504] hover:text-[#e57500] font-bold flex items-center gap-1 transition"
              >
                <span>عرض الكل</span>
                <ChevronLeftIcon className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري تحميل الرحلات...</span>
              </div>
            ) : trips.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
                  <TripsIcon className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800">لا توجد رحلات مسجلة حتى الآن</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  قاعدة بيانات Staging طازجة، يمكنك إضافة رحلة تجريبية الآن بضغطة زر.
                </p>
                <Link
                  href="/trips"
                  className="inline-flex items-center gap-2 btn-vista-primary px-4 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  <span>إنشاء أول رحلة</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {trips.slice(0, 5).map((trip) => (
                  <div
                    key={trip.public_id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between hover:border-[#FD8504]/50 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{trip.title}</span>
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {trip.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500 font-medium">
                        <span className="flex items-center gap-1">
                          <MapPinIcon className="w-3 h-3 text-[#FD8504]" />
                          <span>{trip.country} ({trip.cities?.map((c) => c.name).join(" • ") || "الصين"})</span>
                        </span>
                        <span>•</span>
                        <span>{trip.start_date} إلى {trip.end_date}</span>
                      </div>
                    </div>
                    <Link
                      href={`/trips`}
                      className="text-xs font-bold text-[#FD8504] hover:text-[#e57500] p-2 rounded-lg hover:bg-white transition"
                    >
                      التفاصيل
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* China Destinations Showcase from Figma Design */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">
              أبرز الوجهات والأنشطة السياحية في التطبيق
            </h3>
            <p className="text-xs text-slate-500 mb-4 font-medium">
              الوجهات المدعومة من تطبيق Vista Hub للمسافرين ورجال الأعمال
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FD8504] flex items-center justify-center shrink-0">
                  <MapPinIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">معرض كانتون فيري • Guangzhou</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed font-medium">
                    Canton Fair & Export Fair Complex — مركز التجارة العالمي لرجال الأعمال.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <MapPinIcon className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900">مسجد نيوجيه التاريخي • Beijing</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed font-medium">
                    Niujie Mosque — أقدم وأكبر مسجد في بكين للمسافرين المسلمين.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Backend Status & Quota Summary */}
        <div className="space-y-6">
          {/* Backend Status Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <ActivityIcon className="w-4 h-4 text-[#FD8504]" />
                <span>حالة خادم الـ Staging</span>
              </h3>
              <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                HTTP 200 OK
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-slate-500 font-medium">نقطة الـ API الأساسية:</span>
                <span className="font-mono text-slate-800 font-bold" dir="ltr">api-staging.vistahub.bond</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-slate-500 font-medium">زمن الاستجابة (Latency):</span>
                <span className="font-mono font-bold text-emerald-600">{health.responseTimeMs}ms</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="text-slate-500 font-medium">نظام الحماية والجلسات:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckIcon className="w-3.5 h-3.5" />
                  <span>Sanctum Cookie Guard</span>
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <Link
                href="/system"
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <span>فحص شامل للـ API والخدمات</span>
                <ChevronLeftIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Feature Quotas List */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <FeaturesIcon className="w-4 h-4 text-[#FD8504]" />
                <span>حصص الخدمات (Feature Limits)</span>
              </h3>
              <Link href="/features" className="text-[11px] text-[#FD8504] font-bold hover:underline">
                تعديل
              </Link>
            </div>

            <div className="space-y-2">
              {features.slice(0, 5).map((feat) => (
                <div
                  key={feat.key}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-900">{feat.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono font-medium">{feat.key}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-extrabold text-[#FD8504]">
                      {feat.unlimited ? "غير محدود" : `${feat.default_daily_limit}/يوم`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
