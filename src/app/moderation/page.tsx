"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ModerationReport, ResolveReportPayload } from "@/types";
import { FlagIcon, EyeSlashIcon, CheckIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import {
  Badge,
  Button,
  Card,
  DetailList,
  DetailRow,
  EmptyState,
  ErrorState,
  Field,
  IdText,
  Input,
  Modal,
  Notice,
  PageHeader,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  Switch,
  TableSkeleton,
  Textarea,
  Toolbar,
} from "@/components/ui";
import { reportId } from "@/lib/moderation";
import { reportReason, reportStatus } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

type StatusFilter = "pending" | "in_review" | "actioned" | "dismissed" | "";

function targetType(r: ModerationReport): string {
  return r.target_type || r.target?.type || (r.reel ? "reel" : r.reported_user ? "user" : "");
}

function targetLabel(r: ModerationReport): string {
  if (r.reel) return r.reel.caption || "ريل بدون وصف";
  if (r.reported_user) return r.reported_user.name || "مستخدم";
  if (r.target) return r.target.caption || r.target.name || r.target.public_id || "—";
  return r.target_public_id || "—";
}

const TARGET_LABEL: Record<string, string> = { reel: "ريل", user: "منشئ" };

export default function ModerationPage() {
  const { success, error: toastError } = useToast();

  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [targetFilter, setTargetFilter] = useState("");
  const [olderThan, setOlderThan] = useState("");

  const [page, setPage] = useState(1);
  const [cursor, setCursor] = useState<string | undefined>();
  const [lastPage, setLastPage] = useState<number | undefined>();
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [prevCursor, setPrevCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | undefined>();

  const [detail, setDetail] = useState<ModerationReport | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [hideReel, setHideReel] = useState(true);
  const [hideReason, setHideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReports = useCallback(async () => {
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
      setLoadError(res.status === 403 ? "حسابك لا يملك صلاحية عرض البلاغات." : res.error);
      setReports([]);
    } else {
      setReports(res.items);
      setLastPage(res.lastPage);
      setNextCursor(res.nextCursor ?? null);
      setPrevCursor(res.prevCursor ?? null);
      setTotal(res.total);
    }
    setLoading(false);
  }, [statusFilter, targetFilter, olderThan, page, cursor]);

  useEffect(() => {
    const t = window.setTimeout(loadReports, 0);
    return () => window.clearTimeout(t);
  }, [loadReports]);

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
    const full = await api.getModerationReport(id).catch(() => null);
    if (full) setDetail(full);
    setDetailLoading(false);
  };

  const resolve = async (payload: ResolveReportPayload, okMsg: string, close = true) => {
    if (!detail) return;
    const id = reportId(detail);
    if (!id) return toastError("معرف البلاغ غير متوفر");
    setSubmitting(true);
    const res = await api.resolveModerationReport(id, payload);
    setSubmitting(false);
    if (res.error) return toastError(res.status === 403 ? "حسابك لا يملك صلاحية اتخاذ قرار في البلاغات." : res.error);
    success(okMsg);
    const updated: ModerationReport = res.data && reportId(res.data) ? res.data : { ...detail, ...payload };
    setReports((list) =>
      list
        .map((x) => (reportId(x) === id ? updated : x))
        .filter((x) => !statusFilter || x.status === statusFilter)
    );
    if (close) setDetail(null);
    else setDetail(updated);
  };

  const isReel = detail ? targetType(detail) === "reel" : false;
  const decided = detail ? detail.status === "dismissed" || detail.status === "actioned" : false;

  const takeAction = () => {
    if (isReel && hideReel && !hideReason.trim()) return toastError("اكتب سبب إخفاء الريل.");
    resolve(
      {
        status: "actioned",
        moderation_notes: notes.trim() || undefined,
        ...(isReel && hideReel ? { hide_reel: true, hide_reason: hideReason.trim() } : {}),
      },
      isReel && hideReel ? "تم اتخاذ الإجراء وإخفاء الريل" : "تم اتخاذ الإجراء"
    );
  };

  return (
    <>
      <PageHeader title="البلاغات" description="بلاغات المستخدمين على الريلز والمنشئين. هوية المُبلِّغ لا تظهر." />

      <Card>
        <Toolbar className="lg:flex-row">
          <div className="overflow-x-auto">
            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                resetPaging();
              }}
              options={[
                { value: "pending", label: "جديدة" },
                { value: "in_review", label: "قيد المراجعة" },
                { value: "actioned", label: "تم الإجراء" },
                { value: "dismissed", label: "مرفوضة" },
                { value: "", label: "الكل" },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select
              value={targetFilter}
              onChange={(e) => {
                setTargetFilter(e.target.value);
                resetPaging();
              }}
              className="sm:w-32"
              aria-label="نوع المحتوى"
            >
              <option value="">كل الأنواع</option>
              <option value="reel">ريلز</option>
              <option value="user">منشئون</option>
            </Select>
            <Select
              value={olderThan}
              onChange={(e) => {
                setOlderThan(e.target.value);
                resetPaging();
              }}
              className="sm:w-36"
              aria-label="عمر البلاغ"
            >
              <option value="">أي وقت</option>
              <option value="1">أقدم من ساعة</option>
              <option value="24">أقدم من يوم</option>
              <option value="72">أقدم من 3 أيام</option>
            </Select>
          </div>
        </Toolbar>

        {loading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadReports} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={<FlagIcon />}
            title={statusFilter === "pending" ? "لا توجد بلاغات جديدة" : "لا توجد بلاغات"}
            description={statusFilter === "pending" ? "كل البلاغات تمت مراجعتها." : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th>المحتوى</th>
                  <th>السبب</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {reports.map((r, i) => {
                  const st = reportStatus(r.status);
                  const type = targetType(r);
                  return (
                    <tr key={reportId(r) || i} className="cursor-pointer" onClick={() => openDetail(r)}>
                      <td className="max-w-xs">
                        <div className="flex items-center gap-2">
                          {type && <Badge>{TARGET_LABEL[type] || type}</Badge>}
                          <span className="truncate text-zinc-900">{targetLabel(r)}</span>
                        </div>
                      </td>
                      <td className="text-[13px] text-zinc-700">{reportReason(r.reason)}</td>
                      <td>
                        <Badge tone={st.tone} dot>
                          {st.label}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap text-[13px] text-zinc-500">{formatDateTime(r.created_at)}</td>
                      <td>
                        <Button size="sm" variant="ghost">
                          مراجعة
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={lastPage ? page : undefined}
          lastPage={lastPage}
          total={total}
          hasPrev={!!prevCursor || (!cursor && page > 1)}
          hasNext={!!nextCursor || (lastPage !== undefined && page < lastPage)}
          onPrev={() => (prevCursor ? setCursor(prevCursor) : setPage((p) => p - 1))}
          onNext={() => (nextCursor ? setCursor(nextCursor) : setPage((p) => p + 1))}
        />
      </Card>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="مراجعة البلاغ"
        footer={
          detail &&
          (decided ? (
            <Button loading={submitting} onClick={() => resolve({ status: "in_review" }, "تمت إعادة فتح البلاغ", false)}>
              إعادة فتح البلاغ
            </Button>
          ) : (
            <>
              {detail.status === "pending" && (
                <Button variant="ghost" disabled={submitting} onClick={() => resolve({ status: "in_review" }, "تم تحويل البلاغ إلى قيد المراجعة", false)}>
                  قيد المراجعة
                </Button>
              )}
              <Button
                disabled={submitting}
                onClick={() => resolve({ status: "dismissed", moderation_notes: notes.trim() || undefined }, "تم رفض البلاغ")}
              >
                رفض البلاغ
              </Button>
              <Button
                variant="danger"
                loading={submitting}
                icon={isReel && hideReel ? <EyeSlashIcon /> : <CheckIcon />}
                onClick={takeAction}
              >
                {isReel && hideReel ? "إجراء وإخفاء الريل" : "اتخاذ إجراء"}
              </Button>
            </>
          ))
        }
      >
        {detail &&
          (detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-zinc-200 p-3.5">
                <div className="mb-1.5 flex items-center gap-2">
                  <Badge>{TARGET_LABEL[targetType(detail)] || "محتوى"}</Badge>
                  <Badge tone={reportStatus(detail.status).tone} dot>
                    {reportStatus(detail.status).label}
                  </Badge>
                </div>
                <p className="text-sm text-zinc-900">{targetLabel(detail)}</p>
                {detail.reel?.media_url && (
                  <video src={detail.reel.media_url} controls playsInline className="mt-3 max-h-64 w-full rounded-lg bg-zinc-950" />
                )}
              </div>

              <DetailList>
                <DetailRow label="السبب">{reportReason(detail.reason)}</DetailRow>
                <DetailRow label="تاريخ البلاغ">{formatDateTime(detail.created_at)}</DetailRow>
                {detail.resolved_at && <DetailRow label="تاريخ القرار">{formatDateTime(detail.resolved_at)}</DetailRow>}
                {reportId(detail) && (
                  <DetailRow label="المعرف">
                    <IdText value={reportId(detail)} full />
                  </DetailRow>
                )}
              </DetailList>

              {detail.details && (
                <div>
                  <div className="mb-1 text-[13px] font-medium text-zinc-700">تفاصيل من المُبلِّغ</div>
                  <p className="rounded-lg bg-zinc-50 px-3 py-2.5 text-sm leading-relaxed text-zinc-700">{detail.details}</p>
                </div>
              )}

              {decided ? (
                <Notice tone="neutral">
                  تم البت في هذا البلاغ. لاتخاذ قرار مختلف أعد فتحه أولاً.
                  {detail.moderation_notes ? ` الملاحظات: ${detail.moderation_notes}` : ""}
                </Notice>
              ) : (
                <div className="space-y-3 border-t border-zinc-100 pt-4">
                  <Field label="ملاحظات المراجعة" hint="تُحفظ مع القرار ولا تظهر للمستخدم.">
                    <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />
                  </Field>
                  {isReel && (
                    <>
                      <Switch checked={hideReel} onChange={setHideReel} label="إخفاء الريل عند اتخاذ الإجراء" />
                      {hideReel && (
                        <Field label="سبب الإخفاء" required>
                          <Input value={hideReason} onChange={(e) => setHideReason(e.target.value)} maxLength={500} placeholder="مثال: محتوى غير لائق" />
                        </Field>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
      </Modal>
    </>
  );
}
