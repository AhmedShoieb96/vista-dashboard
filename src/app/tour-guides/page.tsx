"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { TourGuide } from "@/types";
import {
  GuidesIcon,
  CheckIcon,
  XIcon,
  RefreshIcon,
  ShieldIcon,
  EyeIcon,
  CopyIcon,
  PhoneIcon,
  SparklesIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function TourGuidesPage() {
  const { success, error: toastError, info } = useToast();
  const [guides, setGuides] = useState<TourGuide[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters matching GET /tour-guides?status=pending&available=&per_page=15
  const [statusFilter, setStatusFilter] = useState("pending");
  const [availableFilter, setAvailableFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Show Tour Guide Modal (GET /tour-guides/{guide_id})
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [detailGuide, setDetailGuide] = useState<TourGuide | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  // Load Tour Guides (GET /tour-guides)
  const loadGuides = async () => {
    setLoading(true);
    try {
      const res = await api.getTourGuides({
        status: statusFilter === "all" ? undefined : statusFilter,
        available: availableFilter === "" ? undefined : availableFilter,
        page,
      });

      if (res) {
        setGuides(res.data || []);
        setTotalPages(res.meta?.last_page || 1);
        setTotalCount(res.meta?.total || 0);
      }
    } catch {
      toastError("تعذر تحميل قائمة المرشدين");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuides();
  }, [statusFilter, availableFilter, page]);

  // Review Tour Guide (PATCH /tour-guides/{guide_id}/status)
  const handleReview = async (id: string, newStatus: "approved" | "rejected") => {
    setProcessingId(id);
    const res = await api.reviewTourGuide(id, newStatus);
    setProcessingId(null);

    if (res.error) {
      toastError(res.error);
    } else {
      success(newStatus === "approved" ? "تم اعتماد المرشد السياحي بنجاح!" : "تم رفض طلب المرشد");
      if (showModalOpen) {
        setShowModalOpen(false);
      }
      loadGuides();
    }
  };

  // Open Show Tour Guide Modal (GET /tour-guides/{guide_id})
  const handleOpenShowGuide = async (g: TourGuide) => {
    setDetailGuide(g);
    setShowModalOpen(true);
    setDetailLoading(true);
    try {
      const full = await api.getTourGuide(g.public_id);
      if (full) {
        setDetailGuide(full);
      }
    } catch {
      // keep fallback
    } finally {
      setDetailLoading(false);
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
            <GuidesIcon className="w-6 h-6 text-[#FD8504]" />
            <span>مراجعة واعتماد المرشدين السياحيين (Admin Tour Guides)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            مراجعة طلبات الانضمام لمرشدي الجولات في الصين، التحقق من التراخيص واللغات، واعتماد الحسابات أو رفضها.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-700 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs font-bold">
          إجمالي النتائج: <span className="text-[#FD8504]">{totalCount}</span>
        </div>
      </div>

      {/* Filter Bar (status=pending&available=&per_page=15) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">حالة الطلب (status):</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
            >
              <option value="pending">قيد المراجعة (Pending)</option>
              <option value="approved">معتمد (Approved)</option>
              <option value="rejected">مرفوض (Rejected)</option>
              <option value="all">جميع الحالات (All)</option>
            </select>
          </div>

          {/* Availability Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">التوفر (available):</span>
            <select
              value={availableFilter}
              onChange={(e) => {
                setAvailableFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
            >
              <option value="">الكل (All Availability)</option>
              <option value="1">متاح للرحلات (Available)</option>
              <option value="0">غير متاح حالياً (Unavailable)</option>
            </select>
          </div>
        </div>

        <button
          onClick={loadGuides}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition cursor-pointer self-end sm:self-auto"
          title="تحديث القائمة"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
        </button>
      </div>

      {/* Guides Grid / List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري جلب طلبات المرشدين السياحيين...</span>
        </div>
      ) : guides.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <GuidesIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد طلبات مرشدين في هذه الفئة</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {statusFilter === "pending"
              ? "لا توجد طلبات معلقة بانتظار المراجعة حالياً. جميع المرشدين تمت معالجتهم."
              : "لا توجد نتائج مطابقة للفلاتر المحددة حالياً."}
          </p>
          <button
            onClick={() => {
              setStatusFilter("all");
              setAvailableFilter("");
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
          >
            عرض كل الطلبات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {guides.map((g) => {
            const isProcessing = processingId === g.public_id;
            return (
              <div
                key={g.public_id}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-[#FD8504]/50 shadow-xs transition group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        g.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : g.status === "rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {g.status === "approved"
                        ? "معتمد (Approved)"
                        : g.status === "rejected"
                        ? "مرفوض (Rejected)"
                        : "قيد المراجعة (Pending)"}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenShowGuide(g)}
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                        title="عرض تفاصيل المرشد (Show Tour Guide)"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => copyToClipboard(g.public_id, "معرف المرشد")}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        title="نسخ المعرف (Guide ID)"
                      >
                        <CopyIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#FD8504] transition">
                    {g.user?.name || "مرشد سياحي"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {g.user?.phone || "رقم الهاتف غير متاح"}
                  </p>

                  {g.license_number && (
                    <div className="mt-3 text-xs text-slate-700 font-mono flex items-center gap-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <ShieldIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                      <span>رخصة إرشاد: {g.license_number}</span>
                    </div>
                  )}

                  {g.languages && g.languages.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {g.languages.map((lang, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-bold">
                          {lang}
                        </span>
                      ))}
                    </div>
                  )}

                  {g.bio && (
                    <p className="mt-3 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {g.bio}
                    </p>
                  )}

                  <div className="mt-3 text-[10px] text-slate-400 font-mono">
                    Guide ID: {g.public_id.slice(0, 14)}...
                  </div>
                </div>

                {/* Review Action Buttons (PATCH /tour-guides/{id}/status) */}
                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  {g.status === "pending" ? (
                    <>
                      <button
                        disabled={isProcessing}
                        onClick={() => handleReview(g.public_id, "approved")}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        <CheckIcon className="w-3.5 h-3.5" />
                        <span>اعتماد (Approve)</span>
                      </button>

                      <button
                        disabled={isProcessing}
                        onClick={() => handleReview(g.public_id, "rejected")}
                        className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                      >
                        <XIcon className="w-3.5 h-3.5" />
                        <span>رفض (Reject)</span>
                      </button>
                    </>
                  ) : g.status === "approved" ? (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckIcon className="w-3.5 h-3.5 text-emerald-600" />
                        <span>تم الاعتماد كمرشد رسمي</span>
                      </span>
                      <button
                        disabled={isProcessing}
                        onClick={() => handleReview(g.public_id, "rejected")}
                        className="text-[10px] text-rose-600 hover:underline font-bold cursor-pointer"
                      >
                        إلغاء الاعتماد
                      </button>
                    </div>
                  ) : (
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-rose-600">تم رفض الطلب</span>
                      <button
                        disabled={isProcessing}
                        onClick={() => handleReview(g.public_id, "approved")}
                        className="text-[10px] text-emerald-700 hover:underline font-bold cursor-pointer"
                      >
                        إعادة الاعتماد
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center justify-between text-xs text-slate-600 font-medium shadow-xs">
          <span>صفحة {page} من {totalPages} (15 عنصر/صفحة)</span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
            >
              السابق
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
            >
              التالي
            </button>
          </div>
        </div>
      )}

      {/* Show Tour Guide Details Modal (GET /tour-guides/{guide_id}) */}
      {showModalOpen && detailGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GuidesIcon className="w-5 h-5 text-[#FD8504]" />
                <span>ملف المرشد السياحي (Show Tour Guide)</span>
              </h3>
              <button onClick={() => setShowModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب تفاصيل المرشد...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-4">
                {/* Header Profile Box */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500 text-white font-black text-xl flex items-center justify-center shadow-xs shrink-0">
                    {detailGuide.user?.name ? detailGuide.user.name.charAt(0) : "G"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-base font-extrabold text-slate-900 truncate">
                      {detailGuide.user?.name || "مرشد سياحي"}
                    </h4>
                    <p className="text-xs text-slate-600 font-mono mt-0.5">{detailGuide.user?.phone}</p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          detailGuide.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : detailGuide.status === "rejected"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {detailGuide.status === "approved"
                          ? "معتمد (Approved)"
                          : detailGuide.status === "rejected"
                          ? "مرفوض (Rejected)"
                          : "قيد المراجعة (Pending)"}
                      </span>

                      {detailGuide.available !== undefined && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {detailGuide.available ? "متاح للعمل" : "غير متاح"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">رقم رخصة الإرشاد:</span>
                    <span className="font-mono font-bold text-slate-900 block">
                      {detailGuide.license_number || "غير مدخل"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 block">التقييم (Rating):</span>
                    <span className="font-bold text-amber-600 flex items-center gap-1">
                      <span>★</span>
                      <span>{detailGuide.rating ? Number(detailGuide.rating).toFixed(1) : "جديد (5.0)"}</span>
                    </span>
                  </div>
                </div>

                {/* Languages */}
                {detailGuide.languages && detailGuide.languages.length > 0 && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                    <span className="text-[11px] font-bold text-slate-500 block">اللغات المعتمدة:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {detailGuide.languages.map((l, i) => (
                        <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold">
                          {l}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bio */}
                {detailGuide.bio && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                    <span className="text-[11px] font-bold text-slate-500 block">نبذة تعريفية (Bio):</span>
                    <p className="text-slate-700 leading-relaxed">{detailGuide.bio}</p>
                  </div>
                )}

                {/* Guide Public ID */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 block">معرف المرشد (Guide Public ID):</span>
                    <span className="font-mono font-bold text-slate-900">{detailGuide.public_id}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(detailGuide.public_id, "معرف المرشد")}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition cursor-pointer"
                    title="نسخ المعرف"
                  >
                    <CopyIcon className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Review Actions */}
                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    onClick={() => handleReview(detailGuide.public_id, "rejected")}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition cursor-pointer"
                  >
                    رفض الطلب
                  </button>

                  <button
                    onClick={() => handleReview(detailGuide.public_id, "approved")}
                    className="btn-vista-primary px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckIcon className="w-3.5 h-3.5" />
                    <span>اعتماد المرشد (Approve)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
