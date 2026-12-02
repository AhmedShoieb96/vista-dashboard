"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Reel } from "@/types";
import { ReelsIcon, RefreshIcon, EyeIcon, EyeSlashIcon, CopyIcon, XIcon, CheckIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { isReelHidden, formatDateTime } from "@/lib/moderation";

function creatorName(r: Reel): string {
  const c = r.creator || r.user;
  return c?.name || c?.phone || c?.public_id || "منشئ غير معروف";
}

export default function ReelsPage() {
  const { success, error: toastError, info } = useToast();
  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");

  // Pagination (supports both page-based and cursor-based responses)
  const [page, setPage] = useState(1);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [lastPage, setLastPage] = useState<number | undefined>(undefined);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [prevCursor, setPrevCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | undefined>(undefined);

  // Inspect modal (GET /reels/{reel_id})
  const [detail, setDetail] = useState<Reel | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Hide modal (POST /reels/{reel_id}/hide)
  const [hideTarget, setHideTarget] = useState<Reel | null>(null);
  const [hideReason, setHideReason] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadReels = async () => {
    setLoading(true);
    setLoadError(null);
    const res = await api.getReels({ page: cursor ? undefined : page, cursor });
    if (res.error) {
      setLoadError(res.status === 403 ? "حسابك لا يملك صلاحية reels.view" : res.error);
      setReels([]);
    } else {
      setReels(res.items);
      setLastPage(res.lastPage);
      setNextCursor(res.nextCursor ?? null);
      setPrevCursor(res.prevCursor ?? null);
      setTotal(res.total);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadReels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, cursor]);

  const replaceReel = (updated: Reel | undefined, fallback: Reel, hidden: boolean) => {
    const next: Reel = updated && updated.public_id ? updated : { ...fallback, is_hidden: hidden };
    setReels((list) => list.map((r) => (r.public_id === next.public_id ? next : r)));
    if (detail?.public_id === next.public_id) setDetail(next);
  };

  const openDetail = async (r: Reel) => {
    setDetail(r);
    setDetailLoading(true);
    const full = await api.getReel(r.public_id);
    if (full) setDetail(full);
    setDetailLoading(false);
  };

  const submitHide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hideTarget || !hideReason.trim()) return;
    setProcessingId(hideTarget.public_id);
    const res = await api.hideReel(hideTarget.public_id, hideReason.trim());
    setProcessingId(null);
    if (res.error) {
      toastError(res.error);
      return;
    }
    success("تم إخفاء الريل من الـ Feed");
    replaceReel(res.data, { ...hideTarget, hidden_reason: hideReason.trim() }, true);
    setHideTarget(null);
    setHideReason("");
  };

  const handleUnhide = async (r: Reel) => {
    setProcessingId(r.public_id);
    const res = await api.unhideReel(r.public_id);
    setProcessingId(null);
    if (res.error) {
      toastError(res.error);
      return;
    }
    success("تم إظهار الريل مرة أخرى");
    replaceReel(res.data, { ...r, hidden_at: null }, false);
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    info("تم نسخ المعرف إلى الحافظة");
  };

  const visible = reels.filter((r) =>
    visibilityFilter === "all" ? true : visibilityFilter === "hidden" ? isReelHidden(r) : !isReelHidden(r)
  );
  const hasNext = !!nextCursor || (lastPage !== undefined && page < lastPage);
  const hasPrev = !!prevCursor || (!cursor && page > 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <ReelsIcon className="w-6 h-6 text-[#FD8504]" />
            <span>إدارة الريلز (Admin Reels)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            مراجعة الريلز المنشورة من المستخدمين، فحص التفاصيل، وإخفاء أو إظهار المحتوى المخالف.
          </p>
        </div>
        {total !== undefined && (
          <div className="text-xs font-mono text-slate-700 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs font-bold">
            إجمالي الريلز: <span className="text-[#FD8504]">{total}</span>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 shrink-0">حالة الظهور:</span>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value as "all" | "visible" | "hidden")}
            className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            <option value="all">الكل (All)</option>
            <option value="visible">ظاهر (Visible)</option>
            <option value="hidden">مخفي (Hidden)</option>
          </select>
        </div>
        <button
          onClick={loadReels}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition cursor-pointer self-end sm:self-auto"
          title="تحديث القائمة"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري جلب الريلز...</span>
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-xs font-bold text-rose-700">
          تعذر تحميل الريلز: {loadError}
        </div>
      ) : visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <ReelsIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد ريلز في هذه الفئة</h3>
          <p className="text-xs text-slate-500">لم يتم نشر أي ريلز مطابقة حتى الآن.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((r) => {
            const hidden = isReelHidden(r);
            const busy = processingId === r.public_id;
            return (
              <div
                key={r.public_id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-[#FD8504]/50 shadow-xs transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                          hidden
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {hidden ? "مخفي (Hidden)" : "ظاهر (Visible)"}
                      </span>
                      {r.status && r.status !== "hidden" && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                          {r.status}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openDetail(r)}
                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                        title="فحص الريل (Inspect)"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => copy(r.public_id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        title="نسخ المعرف"
                      >
                        <CopyIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-bold text-slate-900 line-clamp-3 leading-relaxed">
                    {r.caption || <span className="text-slate-400 font-medium">بدون وصف</span>}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">{creatorName(r)}</p>
                  <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400 font-mono">
                    <span>{formatDateTime(r.created_at)}</span>
                    {r.duration_seconds ? <span>{r.duration_seconds}s</span> : null}
                    {typeof r.reports_count === "number" && r.reports_count > 0 && (
                      <span className="text-rose-600 font-bold">{r.reports_count} بلاغ</span>
                    )}
                  </div>
                  {hidden && (r.hidden_reason || r.hide_reason) && (
                    <div className="mt-3 text-[11px] text-rose-700 bg-rose-50 border border-rose-100 rounded-xl p-2.5">
                      سبب الإخفاء: {r.hidden_reason || r.hide_reason}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  {hidden ? (
                    <button
                      disabled={busy}
                      onClick={() => handleUnhide(r)}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                    >
                      <EyeIcon className="w-3.5 h-3.5" />
                      <span>إظهار الريل (Unhide)</span>
                    </button>
                  ) : (
                    <button
                      disabled={busy}
                      onClick={() => {
                        setHideTarget(r);
                        setHideReason("");
                      }}
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border border-slate-200 hover:border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                    >
                      <EyeSlashIcon className="w-3.5 h-3.5" />
                      <span>إخفاء الريل (Hide)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {(hasNext || hasPrev) && (
        <div className="p-4 bg-white border border-slate-200 rounded-2xl flex items-center justify-between text-xs text-slate-600 font-medium shadow-xs">
          <span>{lastPage ? `صفحة ${page} من ${lastPage}` : "تصفح النتائج"}</span>
          <div className="flex items-center gap-2">
            <button
              disabled={!hasPrev}
              onClick={() => (prevCursor ? setCursor(prevCursor) : setPage((p) => p - 1))}
              className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
            >
              السابق
            </button>
            <button
              disabled={!hasNext}
              onClick={() => (nextCursor ? setCursor(nextCursor) : setPage((p) => p + 1))}
              className="px-3 py-1 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 disabled:opacity-40 cursor-pointer"
            >
              التالي
            </button>
          </div>
        </div>
      )}

      {/* Inspect Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ReelsIcon className="w-5 h-5 text-[#FD8504]" />
                <span>فحص الريل (Inspect Reel)</span>
              </h3>
              <button onClick={() => setDetail(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب التفاصيل...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-3 text-xs">
                {detail.media_url && (
                  <video src={detail.media_url} controls className="w-full max-h-80 rounded-2xl bg-black" />
                )}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-bold text-slate-500 block mb-1">الوصف (Caption):</span>
                  <p className="text-slate-800 leading-relaxed">{detail.caption || "—"}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">المنشئ:</span>
                    <span className="font-bold text-slate-900">{creatorName(detail)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">الحالة:</span>
                    <span className="font-bold text-slate-900">
                      {isReelHidden(detail) ? "مخفي" : "ظاهر"} {detail.status ? `· ${detail.status}` : ""}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">تاريخ الإنشاء:</span>
                    <span className="font-mono text-slate-900">{formatDateTime(detail.created_at)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">المدة:</span>
                    <span className="font-mono text-slate-900">
                      {detail.duration_seconds ? `${detail.duration_seconds} ثانية` : "—"}
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-500 block">Reel Public ID:</span>
                    <span className="font-mono font-bold text-slate-900 break-all">{detail.public_id}</span>
                  </div>
                  <button onClick={() => copy(detail.public_id)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer">
                    <CopyIcon className="w-4 h-4" />
                  </button>
                </div>
                <details className="p-3 rounded-xl bg-slate-900 text-slate-100">
                  <summary className="cursor-pointer text-[11px] font-bold">Raw JSON</summary>
                  <pre className="mt-2 text-[10px] overflow-x-auto whitespace-pre-wrap" dir="ltr">
                    {JSON.stringify(detail, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hide Modal */}
      {hideTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <form onSubmit={submitHide} className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <EyeSlashIcon className="w-5 h-5 text-rose-600" />
                <span>إخفاء الريل (Hide Reel)</span>
              </h3>
              <button type="button" onClick={() => setHideTarget(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 line-clamp-2">{hideTarget.caption || hideTarget.public_id}</p>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">سبب الإخفاء (reason) *</label>
              <textarea
                required
                value={hideReason}
                onChange={(e) => setHideReason(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="مثال: محتوى غير لائق"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setHideTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={processingId === hideTarget.public_id || !hideReason.trim()}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckIcon className="w-3.5 h-3.5" />
                <span>تأكيد الإخفاء</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
