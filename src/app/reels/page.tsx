"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Reel } from "@/types";
import { ReelsIcon, EyeIcon, EyeSlashIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  Badge,
  Button,
  Card,
  DetailList,
  DetailRow,
  EmptyState,
  ErrorState,
  IdText,
  Modal,
  Notice,
  PageHeader,
  Pagination,
  Segmented,
  Skeleton,
  TableSkeleton,
  Toolbar,
} from "@/components/ui";
import { isReelHidden } from "@/lib/moderation";
import { formatDateTime } from "@/lib/format";

type Visibility = "all" | "visible" | "hidden";

function creatorName(r: Reel): string {
  const c = r.creator || r.user;
  return c?.name || c?.phone || "منشئ غير معروف";
}

export default function ReelsPage() {
  const { success, error: toastError } = useToast();
  const { prompt } = useConfirm();

  const [reels, setReels] = useState<Reel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<Visibility>("all");

  const [page, setPage] = useState(1);
  const [cursor, setCursor] = useState<string | undefined>();
  const [lastPage, setLastPage] = useState<number | undefined>();
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [prevCursor, setPrevCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | undefined>();

  const [detail, setDetail] = useState<Reel | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadReels = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await api.getReels({ page: cursor ? undefined : page, cursor });
    if (res.error) {
      setLoadError(res.status === 403 ? "حسابك لا يملك صلاحية عرض الريلز." : res.error);
      setReels([]);
    } else {
      setReels(res.items);
      setLastPage(res.lastPage);
      setNextCursor(res.nextCursor ?? null);
      setPrevCursor(res.prevCursor ?? null);
      setTotal(res.total);
    }
    setLoading(false);
  }, [page, cursor]);

  useEffect(() => {
    const t = window.setTimeout(loadReels, 0);
    return () => window.clearTimeout(t);
  }, [loadReels]);

  const applyUpdate = (updated: Reel | undefined, fallback: Reel) => {
    const next = updated?.public_id ? updated : fallback;
    setReels((list) => list.map((r) => (r.public_id === next.public_id ? next : r)));
    setDetail((d) => (d?.public_id === next.public_id ? next : d));
  };

  const hide = async (r: Reel) => {
    const reason = await prompt({
      title: "إخفاء الريل",
      description: "لن يظهر الريل في الصفحة العامة. يمكنك إظهاره لاحقاً.",
      label: "سبب الإخفاء",
      placeholder: "مثال: محتوى غير لائق",
      confirmLabel: "إخفاء",
      tone: "danger",
    });
    if (!reason) return;
    setProcessingId(r.public_id);
    const res = await api.hideReel(r.public_id, reason);
    setProcessingId(null);
    if (res.error) return toastError(res.error);
    success("تم إخفاء الريل");
    applyUpdate(res.data, { ...r, is_hidden: true, hidden_reason: reason });
  };

  const unhide = async (r: Reel) => {
    setProcessingId(r.public_id);
    const res = await api.unhideReel(r.public_id);
    setProcessingId(null);
    if (res.error) return toastError(res.error);
    success("تم إظهار الريل");
    applyUpdate(res.data, { ...r, is_hidden: false, hidden_at: null });
  };

  const openDetail = async (r: Reel) => {
    setDetail(r);
    setDetailLoading(true);
    const full = await api.getReel(r.public_id).catch(() => null);
    if (full) setDetail(full);
    setDetailLoading(false);
  };

  const visible = reels.filter((r) =>
    visibility === "all" ? true : visibility === "hidden" ? isReelHidden(r) : !isReelHidden(r)
  );

  const actionButton = (r: Reel) => {
    const busy = processingId === r.public_id;
    return isReelHidden(r) ? (
      <Button size="sm" icon={<EyeIcon />} loading={busy} onClick={() => unhide(r)}>
        إظهار
      </Button>
    ) : (
      <Button size="sm" variant="danger-soft" icon={<EyeSlashIcon />} loading={busy} onClick={() => hide(r)}>
        إخفاء
      </Button>
    );
  };

  return (
    <>
      <PageHeader title="الريلز" description="الفيديوهات القصيرة التي ينشرها المستخدمون." />

      <Card>
        <Toolbar>
          <Segmented<Visibility>
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: "all", label: "الكل" },
              { value: "visible", label: "ظاهرة" },
              { value: "hidden", label: "مخفية" },
            ]}
          />
          {typeof total === "number" && <span className="text-[13px] text-zinc-500 tabular-nums">{total} ريل</span>}
        </Toolbar>

        {loading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={loadReels} />
        ) : visible.length === 0 ? (
          <EmptyState icon={<ReelsIcon />} title="لا توجد ريلز" description={visibility !== "all" ? "لا توجد ريلز في هذا التصنيف." : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[700px]">
              <thead>
                <tr>
                  <th>الريل</th>
                  <th>النشر</th>
                  <th>البلاغات</th>
                  <th>الحالة</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const hidden = isReelHidden(r);
                  return (
                    <tr key={r.public_id}>
                      <td className="max-w-sm">
                        <button onClick={() => openDetail(r)} className="block w-full cursor-pointer text-start">
                          <div className="line-clamp-2 text-zinc-900 hover:text-brand-700">
                            {r.caption || <span className="text-zinc-400">بدون وصف</span>}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-zinc-500">{creatorName(r)}</div>
                        </button>
                      </td>
                      <td className="whitespace-nowrap text-[13px] text-zinc-600">{formatDateTime(r.created_at)}</td>
                      <td className="tabular-nums">
                        {typeof r.reports_count === "number" && r.reports_count > 0 ? (
                          <span className="font-medium text-red-600">{r.reports_count}</span>
                        ) : (
                          <span className="text-zinc-400">0</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={hidden ? "danger" : "success"} dot>
                          {hidden ? "مخفي" : "ظاهر"}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex justify-end">{actionButton(r)}</div>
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
          hasPrev={!!prevCursor || (!cursor && page > 1)}
          hasNext={!!nextCursor || (lastPage !== undefined && page < lastPage)}
          onPrev={() => (prevCursor ? setCursor(prevCursor) : setPage((p) => p - 1))}
          onNext={() => (nextCursor ? setCursor(nextCursor) : setPage((p) => p + 1))}
        />
      </Card>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="تفاصيل الريل" footer={detail && actionButton(detail)}>
        {detail &&
          (detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="aspect-video w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          ) : (
            <div className="space-y-4">
              {detail.media_url && (
                <video src={detail.media_url} controls playsInline className="max-h-80 w-full rounded-lg bg-zinc-950" />
              )}
              {isReelHidden(detail) && (detail.hidden_reason || detail.hide_reason) && (
                <Notice tone="danger">سبب الإخفاء: {detail.hidden_reason || detail.hide_reason}</Notice>
              )}
              {detail.caption && <p className="text-sm leading-relaxed text-zinc-700">{detail.caption}</p>}
              <DetailList>
                <DetailRow label="المنشئ">{creatorName(detail)}</DetailRow>
                <DetailRow label="الحالة">
                  {isReelHidden(detail) ? "مخفي" : "ظاهر"}
                  {detail.status && <span className="ms-1.5 text-xs font-normal text-zinc-500">({detail.status})</span>}
                </DetailRow>
                <DetailRow label="تاريخ النشر">{formatDateTime(detail.created_at)}</DetailRow>
                {detail.duration_seconds ? <DetailRow label="المدة">{detail.duration_seconds} ثانية</DetailRow> : null}
                <DetailRow label="المعرف">
                  <IdText value={detail.public_id} full />
                </DetailRow>
              </DetailList>
              <details className="group rounded-lg border border-zinc-200 text-xs">
                <summary className="cursor-pointer select-none px-3 py-2 text-zinc-500 hover:text-zinc-800">البيانات الخام (JSON)</summary>
                <pre className="ltr max-h-64 overflow-auto border-t border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] leading-relaxed text-zinc-700">
                  {JSON.stringify(detail, null, 2)}
                </pre>
              </details>
            </div>
          ))}
      </Modal>
    </>
  );
}
