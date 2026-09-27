"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { User, UserFeatureLimit, UserFeatureUsage } from "@/types";
import {
  UsersIcon,
  SearchIcon,
  RefreshIcon,
  FeaturesIcon,
  CheckIcon,
  XIcon,
  EyeIcon,
  CopyIcon,
  PhoneIcon,
  ShieldIcon,
  ClockIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function UsersPage() {
  const { success, error: toastError, info } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (matching GET /users?search=&role=&status=&profile_completed=&per_page=15)
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [profileCompletedFilter, setProfileCompletedFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Show User Modal (GET /users/{user_public_id})
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // User Quotas Modal
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [limitsModalOpen, setLimitsModalOpen] = useState(false);
  const [limitsLoading, setLimitsLoading] = useState(false);
  const [featureLimits, setFeatureLimits] = useState<UserFeatureLimit[]>([]);
  const [featureUsage, setFeatureUsage] = useState<UserFeatureUsage[]>([]);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  // Load Users (GET /users)
  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.getUsers({
        page,
        search: search.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        profile_completed: profileCompletedFilter || undefined,
      });

      if (res) {
        setUsers(res.data || []);
        setTotalPages(res.meta?.last_page || 1);
        setTotalCount(res.meta?.total || 0);
      }
    } catch {
      toastError("تعذر تحميل قائمة المستخدمين");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [page, roleFilter, statusFilter, profileCompletedFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadUsers();
  };

  // Open Show User Details Modal (GET /users/{user_public_id})
  const handleOpenShowUser = async (u: User) => {
    setDetailUser(u);
    setShowModalOpen(true);
    setDetailLoading(true);
    try {
      const full = await api.getUser(u.public_id);
      if (full) {
        setDetailUser(full);
      }
    } catch {
      // keep fallback
    } finally {
      setDetailLoading(false);
    }
  };

  // Open Feature Quotas Modal
  const handleOpenLimits = async (u: User) => {
    setSelectedUser(u);
    setLimitsModalOpen(true);
    setLimitsLoading(true);
    try {
      const [limits, usage] = await Promise.all([
        api.getUserFeatureLimits(u.public_id),
        api.getUserFeatureUsage(u.public_id),
      ]);
      setFeatureLimits(limits || []);
      setFeatureUsage(usage || []);
    } catch {
      toastError("تعذر تحميل كوتا المستخدم");
    } finally {
      setLimitsLoading(false);
    }
  };

  // Update Feature Limit Override
  const handleUpdateLimit = async (
    featureKey: string,
    mode: "inherit" | "unlimited" | "custom",
    dailyLimit?: number
  ) => {
    if (!selectedUser) return;
    setUpdatingKey(featureKey);
    const res = await api.setUserFeatureLimit(selectedUser.public_id, featureKey, {
      mode,
      daily_limit: dailyLimit,
    });
    setUpdatingKey(null);

    if (res.error) {
      toastError(res.error);
    } else {
      success(`تم تحديث كوتا خدمة ${featureKey} بنجاح`);
      const updated = await api.getUserFeatureLimits(selectedUser.public_id);
      setFeatureLimits(updated || []);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    info(`تم نسخ ${label} إلى الحافظة`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <UsersIcon className="w-6 h-6 text-[#FD8504]" />
            <span>إدارة المستخدمين والحسابات (Admin Users)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            استعراض حسابات المسافرين، التحقق من أرقام الهواتف SMS، مراقبة الأدوار وتخصيص كوتا الميزات.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-700 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs font-bold">
          إجمالي المستخدمين: <span className="text-[#FD8504]">{totalCount}</span>
        </div>
      </div>

      {/* Filter / Search Bar matching GET /users?search=&role=&status=&profile_completed=&per_page=15 */}
      <form onSubmit={handleSearchSubmit} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="relative w-full lg:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو رقم الهاتف..."
            className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-[#FD8504] focus:bg-white placeholder-slate-400"
          />
          <SearchIcon className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            <option value="">جميع الأدوار (role)</option>
            <option value="regular_user">مستخدم عادي (Regular)</option>
            <option value="tour_guide">مرشد سياحي (Tour Guide)</option>
            <option value="super_admin">مسؤول سوبر (Super Admin)</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            <option value="">جميع الحالات (status)</option>
            <option value="active">نشط (Active)</option>
            <option value="suspended">معلق (Suspended)</option>
          </select>

          {/* Profile Completed Filter */}
          <select
            value={profileCompletedFilter}
            onChange={(e) => {
              setProfileCompletedFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            <option value="">حالة الملف (profile_completed)</option>
            <option value="1">ملف مكتمل (Completed)</option>
            <option value="0">غير مكتمل (Incomplete)</option>
          </select>

          <button
            type="submit"
            className="btn-vista-primary px-4 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer"
          >
            تطبيق الفلتر
          </button>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
              setStatusFilter("");
              setProfileCompletedFilter("");
              setPage(1);
              loadUsers();
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition cursor-pointer"
            title="إعادة تعيين وتحديث"
          >
            <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
          </button>
        </div>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold">جاري جلب بيانات المستخدمين من السيرفر...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="p-16 text-center text-xs text-slate-500 space-y-2">
            <UsersIcon className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="font-bold text-slate-700">لم يتم العثور على أي مستخدمين مطابقين</div>
            <p className="text-slate-400">جرّب مسح الفلاتر أو البحث برقم هاتف أو اسم آخر.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-bold">المستخدم (User)</th>
                  <th className="px-5 py-3.5 font-bold">رقم الهاتف (Phone)</th>
                  <th className="px-5 py-3.5 font-bold">توثيق الهاتف</th>
                  <th className="px-5 py-3.5 font-bold">اكتمال الملف</th>
                  <th className="px-5 py-3.5 font-bold">الدور (Roles)</th>
                  <th className="px-5 py-3.5 font-bold">الحالة</th>
                  <th className="px-5 py-3.5 font-bold text-center">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.public_id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-orange-100 text-[#FD8504] font-black text-xs flex items-center justify-center shrink-0 border border-orange-200">
                          {u.name ? u.name.charAt(0) : "U"}
                        </div>
                        <div>
                          <div className="font-extrabold text-slate-900">{u.name || "مستخدم جديد"}</div>
                          <div className="font-mono text-[10px] text-slate-400 flex items-center gap-1">
                            <span>{u.public_id.slice(0, 14)}...</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-mono text-slate-800 dir-ltr text-right font-semibold">
                      {u.phone}
                    </td>

                    <td className="px-5 py-4">
                      {u.phone_verified_at ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                          <CheckIcon className="w-3 h-3" />
                          <span>موثق بالـ SMS</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold">
                          <span>قيد التحقق</span>
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      {u.profile_completed ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                          مكتمل
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                          غير مكتمل
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 flex-wrap">
                        {(u.roles || ["regular_user"]).map((r) => (
                          <span
                            key={r}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              r === "tour_guide"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : r === "super_admin" || r === "admin"
                                ? "bg-purple-50 text-purple-800 border-purple-200"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {r}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {u.status === "active" ? "نشط" : "معلق"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* Show User Details */}
                        <button
                          onClick={() => handleOpenShowUser(u)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                          title="عرض تفاصيل المستخدم (Show User)"
                        >
                          <EyeIcon className="w-4 h-4" />
                        </button>

                        {/* Feature Quotas */}
                        <button
                          onClick={() => handleOpenLimits(u)}
                          className="btn-vista-primary px-2.5 py-1 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 shadow-xs cursor-pointer"
                          title="تخصيص الكوتا"
                        >
                          <FeaturesIcon className="w-3.5 h-3.5" />
                          <span>الكوتا</span>
                        </button>

                        {/* Copy ID */}
                        <button
                          onClick={() => copyToClipboard(u.public_id, "معرف المستخدم")}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                          title="نسخ المعرف (User Public ID)"
                        >
                          <CopyIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600 font-medium">
            <span>صفحة {page} من {totalPages} (15 عنصر/صفحة)</span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
              >
                السابق
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 1. Show User Modal (GET /users/{user_public_id}) */}
      {showModalOpen && detailUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-[#FD8504]" />
                <span>ملف المستخدم (Show User Details)</span>
              </h3>
              <button onClick={() => setShowModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب تفاصيل الحساب...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-4">
                {/* Header card with avatar */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-[#FD8504] text-white font-black text-xl flex items-center justify-center shadow-xs shrink-0">
                    {detailUser.name ? detailUser.name.charAt(0) : "U"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-extrabold text-slate-900 truncate">
                      {detailUser.name || "مستخدم Vista Hub"}
                    </h4>
                    <p className="text-xs text-slate-600 font-mono mt-0.5">{detailUser.phone}</p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {detailUser.status === "active" ? "حساب نشط (Active)" : "حساب معلق"}
                      </span>
                      {detailUser.profile_completed && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          الملف مكتمل
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">رقم الهاتف (E.164):</span>
                    <span className="font-mono font-bold text-slate-900 dir-ltr text-right block">
                      {detailUser.phone}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold block">
                      {detailUser.phone_verified_at ? "تم التحقق عبر SMS" : "غير موثق"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">البريد الإلكتروني:</span>
                    <span className="font-bold text-slate-900 truncate block">
                      {detailUser.email || "غير مسجل"}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      {detailUser.email_verified_at ? "موثق" : "لم يتم التوثيق"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">اللغة المفضلة:</span>
                    <span className="font-semibold text-slate-900 uppercase">
                      {detailUser.preferred_locale || "ar"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">آخر تسجيل دخول:</span>
                    <span className="font-medium text-slate-700">
                      {detailUser.last_login_at
                        ? new Date(detailUser.last_login_at).toLocaleDateString()
                        : "غير متاح"}
                    </span>
                  </div>
                </div>

                {/* Public ID card with copy */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block">المعرف العام (User Public ID):</span>
                    <span className="font-mono font-bold text-slate-900">{detailUser.public_id}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(detailUser.public_id, "معرف المستخدم")}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition cursor-pointer"
                    title="نسخ المعرف"
                  >
                    <CopyIcon className="w-4 h-4" />
                  </button>
                </div>

                {/* Tour Guide Section if applicable */}
                {detailUser.tour_guide && (
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs space-y-1.5">
                    <span className="font-bold text-amber-800 block">بيانات المرشد السياحي (Tour Guide):</span>
                    <div className="text-[11px] text-slate-700">
                      حالة الاعتماد: <span className="font-bold">{detailUser.tour_guide.status}</span>
                      {detailUser.tour_guide.license_number && ` • رخصة: ${detailUser.tour_guide.license_number}`}
                    </div>
                  </div>
                )}

                {/* Action button to open quotas */}
                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    onClick={() => {
                      setShowModalOpen(false);
                      handleOpenLimits(detailUser);
                    }}
                    className="btn-vista-primary px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <FeaturesIcon className="w-3.5 h-3.5" />
                    <span>تخصيص كوتا الميزات لهذا المستخدم</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. User Feature Limits & Quotas Modal */}
      {limitsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FeaturesIcon className="w-5 h-5 text-[#FD8504]" />
                  <span>حصص وكوتا المستخدم: {selectedUser?.name || selectedUser?.phone}</span>
                </h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  User ID: {selectedUser?.public_id}
                </p>
              </div>
              <button onClick={() => setLimitsModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3">
              {limitsLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-semibold">جاري تحميل استهلاك الكوتا...</span>
                </div>
              ) : (
                (Array.isArray(featureLimits) ? featureLimits : []).map((fl) => {
                  const usage = Array.isArray(featureUsage) ? featureUsage.find((u) => u.key === fl.key) : undefined;
                  const isUpdating = updatingKey === fl.key;

                  return (
                    <div
                      key={fl.key}
                      className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-xs text-slate-900">{fl.key}</span>
                          <span className="text-[10px] text-slate-500 font-medium block">
                            الوضع الحالي: <span className="text-[#FD8504] font-bold">{fl.mode}</span>
                            {fl.daily_limit !== null && ` • الحد: ${fl.daily_limit}/يوم`}
                          </span>
                        </div>

                        {usage && (
                          <div className="text-left text-[11px] font-mono text-slate-700 font-medium">
                            استهلاك اليوم: <span className="font-bold text-slate-900">{usage.current_day_usage}</span>
                            {usage.remaining_quota !== null && ` (المتبقي: ${usage.remaining_quota})`}
                          </div>
                        )}
                      </div>

                      {/* Mode Switcher Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                        <button
                          disabled={isUpdating}
                          onClick={() => handleUpdateLimit(fl.key, "inherit")}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            fl.mode === "inherit"
                              ? "bg-slate-700 text-white"
                              : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          افتراضي النظام (Inherit)
                        </button>

                        <button
                          disabled={isUpdating}
                          onClick={() => handleUpdateLimit(fl.key, "unlimited")}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            fl.mode === "unlimited"
                              ? "bg-emerald-600 text-white"
                              : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          غير محدود (Unlimited)
                        </button>

                        <button
                          disabled={isUpdating}
                          onClick={() => {
                            const val = prompt("أدخل الحد اليومي الجديد لهذا المستخدم:", String(fl.daily_limit || 10));
                            if (val && !isNaN(Number(val))) {
                              handleUpdateLimit(fl.key, "custom", Number(val));
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            fl.mode === "custom"
                              ? "btn-vista-primary"
                              : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          تحديد كوتا خاصة (Custom)
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
