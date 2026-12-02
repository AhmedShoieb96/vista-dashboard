"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ModerationReport, ResolveReportPayload } from "@/types";
import { FlagIcon, RefreshIcon, EyeIcon, CopyIcon, XIcon, CheckIcon, EyeSlashIcon, AlertCircleIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { reportId, formatDateTime } from "@/lib/moderation";

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: "بانتظار المراجعة (Pending)", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  in_review: { label: "قيد المراجعة (In review)", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  dismissed: { label: "مرفوض (Dismissed)", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  actioned: { label: "تم اتخاذ إجراء (Actioned)", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

const REASON_LABELS: Record<string, string> = {
  harassment: "تحرش / إساءة",
  spam: "سبام",
  hate: "خطاب كراهية",
  violence: "عنف",
  nudity: "محتوى جنسي",
  sexual: "محتوى جنسي",
  misinformation: "معلومات مضللة",
  copyright: "حقوق ملكية",
  self_harm: "إيذاء النفس",
  other: "أخرى",
};

function statusBadge(status: string) {
  const m = STATUS_META[status] || { label: status, cls: "bg-slate-100 text-slate-600 border-slate-200" };
  return <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${m.cls}`}>{m.label}</span>;
}

function targetType(r: ModerationReport): string {
  return r.target_type || r.target?.type || (r.reel ? "reel" : r.reported_user ? "user" : "—");
}

function targetLabel(r: ModerationReport): string {
  if (r.reel) return r.reel.caption || r.reel.public_id;
  if (r.reported_user) return r.reported_user.name || r.reported_user.public_id || "مستخدم";
  if (r.target) return r.target.caption || r.target.name || r.target.public_id || "—";
  return r.target_public_id || "—";
}

function isDecided(status: string) {
  return status === "dismissed" || status === "actioned";
}

export default function ModerationPage() {
  const { success, error: toastError, info } = useToast();
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters: status, target_type, older_than_hours
  const [statusFilter, setStatusFilter] = useState("pending");
  const [targetFilter, setTargetFilter] = useState("");
  const [olderThan, setOlderThan] = useState("");

  // Pagination (page or cursor)
  const [page, setPage] = useState(1);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [lastPage, setLastPage] = useState<number | undefined>(undefined);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [prevCursor, setPrevCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | undefined>(undefined);

  // Detail + decision
  const [detail, setDetail] = useState<ModerationReport | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [hideReel, setHideReel] = useState(true);
  const [hideReason, setHideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReports = async () => {
    setLoading(true);
    setLoadError(null);
    const res = await api.getModerationReports({
      status: statusFilter || undefined,
      target_type: targetFilter || undefined,
      older_than_hours: olderThan ? Number(olderThan) : undefined,
      page: cursor ? undefined : page,
      cursor,
    });
    if (res.error) {
      setLoadError(res.status === 403 ? "حسابك لا يملك صلاحية reels.view" : res.error);
      setReports([]);
    } else {
      setReports(res.items);
      setLastPage(res.lastPage);
      setNextCursor(res.nextCursor ?? null);
      setPrevCursor(res.prevCursor ?? null);
      setTotal(res.total);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, targetFilter, olderThan, page, cursor]);

  const resetPaging = () => {
    setPage(1);
    setCursor(undefined);
  };

  const openDetail = async (r: ModerationReport) => {
    setDetail(r);
    setNotes(r.moderation_notes || "");
    setHideReel(true);
    setHideReason("");
    const id = reportId(r);
    if (!id) return;
    setDetailLoading(true);
    const full = await api.getModerationReport(id);
    if (full) setDetail(full);
    setDetailLoading(false);
  };

  const resolve = async (payload: ResolveReportPayload, okMsg: string) => {
    if (!detail) return;
    const id = reportId(detail);
    if (!id) {
      toastError("معرف البلاغ غير متوفر");
      return;
    }
    setSubmitting(true);
    const res = await api.resolveModerationReport(id, payload);
    setSubmitting(false);
    if (res.error) {
      toastError(res.status === 403 ? "حسابك لا يملك صلاحية reels.moderate" : res.error);
      return;
    }
    success(okMsg);
    const updated: ModerationReport = res.data && reportId(res.data) ? res.data : { ...detail, ...payload };
    setDetail(updated);
    setReports((list) => list.map((x) => (reportId(x) === id ? updated : x)));
  };

  const handleDismiss = () =>
    resolve({ status: "dismissed", moderation_notes: notes.trim() || undefined }, "تم رفض البلاغ (Dismissed)");

  const handleAction = () => {
    const isReel = targetType(detail!) === "reel";
    if (isReel && hideReel && !hideReason.trim()) {
      toastError("اكتب سبب إخفاء الريل");
      return;
    }
    resolve(
      {
        status: "actioned",
        moderation_notes: notes.trim() || undefined,
        ...(isReel && hideReel ? { hide_reel: true, hide_reason: hideReason.trim() } : {}),
      },
      isReel && hideReel ? "تم اتخاذ الإجراء وإخفاء الريل" : "تم اتخاذ الإجراء على البلاغ"
    );
  };

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    info("تم نسخ المعرف إلى الحافظة");
  };

  const hasNext = !!nextCursor || (lastPage !== undefined && page < lastPage);
  const hasPrev = !!prevCursor || (!cursor && page > 1);
  const selectCls =
    "px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <FlagIcon className="w-6 h-6 text-[#FD8504]" />
            <span>بلاغات المحتوى (Moderation Reports)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            مراجعة بلاغات المستخدمين على الريلز والمنشئين، ورفضها أو اتخاذ إجراء وإخفاء المحتوى. هوية المُبلِّغ مخفية.
          </p>
        </div>
        {total !== undefined && (
          <div className="text-xs font-mono text-slate-700 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs font-bold">
            إجمالي النتائج: <span className="text-[#FD8504]">{total}</span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">الحالة (status):</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                resetPaging();
              }}
              className={selectCls}
            >
              <option value="pending">بانتظار المراجعة (Pending)</option>
              <option value="in_review">قيد المراجعة (In review)</option>
              <option value="actioned">تم اتخاذ إجراء (Actioned)</option>
              <option value="dismissed">مرفوض (Dismissed)</option>
              <option value="">الكل (All)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">النوع (target_type):</span>
            <select
              value={targetFilter}
              onChange={(e) => {
                setTargetFilter(e.target.value);
                resetPaging();
              }}
              className={selectCls}
            >
              <option value="">الكل</option>
              <option value="reel">ريل (Reel)</option>
              <option value="user">منشئ (Creator)</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 shrink-0">أقدم من:</span>
            <select
              value={olderThan}
              onChange={(e) => {
                setOlderThan(e.target.value);
                resetPaging();
              }}
              className={selectCls}
            >
              <option value="">أي وقت</option>
              <option value="1">ساعة</option>
              <option value="6">6 ساعات</option>
              <option value="24">24 ساعة</option>
              <option value="72">3 أيام</option>
            </select>
          </div>
        </div>
        <button
          onClick={loadReports}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition cursor-pointer self-end sm:self-auto"
          title="تحديث القائمة"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري جلب البلاغات...</span>
        </div>
      ) : loadError ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-xs font-bold text-rose-700">
          تعذر تحميل البلاغات: {loadError}
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <FlagIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد بلاغات</h3>
          <p className="text-xs text-slate-500">لا توجد بلاغات مطابقة للفلاتر المحددة حالياً.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-x-auto">
          <table className="w-full text-xs min-w-[720px]">
            <thead className="bg-slate-50 text-slate-500 text-[11px] font-bold">
              <tr>
                <th className="text-start px-4 py-3">النوع</th>
                <th className="text-start px-4 py-3">المحتوى المُبلَّغ عنه</th>
                <th className="text-start px-4 py-3">السبب</th>
                <th className="text-start px-4 py-3">الحالة</th>
                <th className="text-start px-4 py-3">التاريخ</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map((r, i) => (
                <tr key={reportId(r) || i} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700">
                      {targetType(r) === "reel" ? "ريل" : targetType(r) === "user" ? "منشئ" : targetType(r)}
                    </span>
                  </td>
                  <td className="px-4 py-3 max-w-[260px]">
                    <span className="line-clamp-2 font-semibold text-slate-800">{targetLabel(r)}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{REASON_LABELS[r.reason] || r.reason}</td>
                  <td className="px-4 py-3">{statusBadge(r.status)}</td>
                  <td className="px-4 py-3 font-mono text-[10px] text-slate-500">{formatDateTime(r.created_at)}</td>
                  <td className="px-4 py-3 text-end">
                    <button
                      onClick={() => openDetail(r)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#FD8504] hover:text-white text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer"
                    >
                      <EyeIcon className="w-3.5 h-3.5" />
                      <span>مراجعة</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {/* Review Modal */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FlagIcon className="w-5 h-5 text-[#FD8504]" />
                <span>مراجعة البلاغ (Inspect Report)</span>
              </h3>
              <button onClick={() => setDetail(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب تفاصيل البلاغ...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-3 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {statusBadge(detail.status)}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700">
                    {targetType(detail)}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{formatDateTime(detail.created_at)}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[11px] font-bold text-slate-500 block">المحتوى المُبلَّغ عنه:</span>
                  <p className="font-semibold text-slate-900">{targetLabel(detail)}</p>
                  {detail.reel?.media_url && (
                    <video src={detail.reel.media_url} controls className="mt-2 w-full max-h-64 rounded-xl bg-black" />
                  )}
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[11px] font-bold text-slate-500 block">السبب:</span>
                  <p className="font-bold text-slate-900">{REASON_LABELS[detail.reason] || detail.reason}</p>
                  {detail.details && <p className="text-slate-700 leading-relaxed">{detail.details}</p>}
                </div>

                {reportId(detail) && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold text-slate-500 block">Report ID:</span>
                      <span className="font-mono font-bold text-slate-900 break-all">{reportId(detail)}</span>
                    </div>
                    <button onClick={() => copy(reportId(detail))} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer">
                      <CopyIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {isDecided(detail.status) ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        تم البت في هذا البلاغ. لاتخاذ قرار مختلف يجب إعادة فتحه أولاً.
                        {detail.moderation_notes ? ` ملاحظات: ${detail.moderation_notes}` : ""}
                      </span>
                    </div>
                    <button
                      disabled={submitting}
                      onClick={() => resolve({ status: "in_review" }, "تم إعادة فتح البلاغ للمراجعة")}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-bold text-[11px] hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                    >
                      إعادة الفتح للمراجعة (In review)
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">ملاحظات المراجعة (moderation_notes)</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        maxLength={1000}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                      />
                    </div>

                    {targetType(detail) === "reel" && (
                      <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 space-y-2">
                        <label className="flex items-center gap-2 font-bold text-rose-800 cursor-pointer">
                          <input type="checkbox" checked={hideReel} onChange={(e) => setHideReel(e.target.checked)} />
                          <span>إخفاء الريل مع اتخاذ الإجراء (hide_reel)</span>
                        </label>
                        {hideReel && (
                          <input
                            value={hideReason}
                            onChange={(e) => setHideReason(e.target.value)}
                            placeholder="سبب الإخفاء (hide_reason)"
                            maxLength={500}
                            className="w-full px-3 py-2 rounded-lg bg-white border border-rose-200 text-xs focus:outline-none focus:border-rose-400"
                          />
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {detail.status === "pending" && (
                        <button
                          disabled={submitting}
                          onClick={() => resolve({ status: "in_review" }, "تم تحويل البلاغ إلى قيد المراجعة")}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 cursor-pointer disabled:opacity-50"
                        >
                          قيد المراجعة
                        </button>
                      )}
                      <button
                        disabled={submitting}
                        onClick={handleDismiss}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <XIcon className="w-3.5 h-3.5" />
                        <span>رفض البلاغ (Dismiss)</span>
                      </button>
                      <button
                        disabled={submitting}
                        onClick={handleAction}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {targetType(detail) === "reel" && hideReel ? (
                          <EyeSlashIcon className="w-3.5 h-3.5" />
                        ) : (
                          <CheckIcon className="w-3.5 h-3.5" />
                        )}
                        <span>اتخاذ إجراء (Action)</span>
                      </button>
                    </div>
                  </div>
                )}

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
    </div>
  );
}
