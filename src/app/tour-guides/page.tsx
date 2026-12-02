"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { TourGuide } from "@/types";
import { GuidesIcon, CheckIcon, XIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  Avatar,
  Badge,
  Button,
  Card,
  DetailList,
  DetailRow,
  EmptyState,
  IdText,
  Modal,
  PageHeader,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  TableSkeleton,
  Toolbar,
} from "@/components/ui";
import { guideStatus } from "@/lib/labels";
import { formatDate } from "@/lib/format";

type StatusFilter = "pending" | "approved" | "rejected" | "all";

export default function TourGuidesPage() {
  const { success, error: toastError } = useToast();
  const { confirm } = useConfirm();

  const [guides, setGuides] = useState<TourGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [availableFilter, setAvailableFilter] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState<number | undefined>();

  const [detail, setDetail] = useState<TourGuide | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadGuides = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getTourGuides({
        status: statusFilter === "all" ? undefined : statusFilter,
        available: availableFilter || undefined,
        page,
      });
      setGuides(res?.data || []);
      setLastPage(res?.meta?.last_page || 1);
      setTotal(res?.meta?.total);
    } catch {
      toastError("تعذر تحميل المرشدين");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, availableFilter, page, toastError]);

  useEffect(() => {
    const t = window.setTimeout(loadGuides, 0);
    return () => window.clearTimeout(t);
  }, [loadGuides]);

  const review = async (g: TourGuide, status: "approved" | "rejected") => {
    if (status === "rejected") {
      const ok = await confirm({
        title: g.status === "approved" ? "إلغاء اعتماد المرشد؟" : "رفض الطلب؟",
        description: `${g.user?.name || "المرشد"} لن يتمكن من إدارة المجموعات كمرشد.`,
        confirmLabel: g.status === "approved" ? "إلغاء الاعتماد" : "رفض",
        tone: "danger",
      });
      if (!ok) return;
    }
    setProcessingId(g.public_id);
    const res = await api.reviewTourGuide(g.public_id, status);
    setProcessingId(null);
    if (res.error) return toastError(res.error);
    success(status === "approved" ? "تم اعتماد المرشد" : "تم رفض الطلب");
    setDetail(null);
    loadGuides();
  };

  const openDetail = async (g: TourGuide) => {
    setDetail(g);
    setDetailLoading(true);
    const full = await api.getTourGuide(g.public_id).catch(() => null);
    if (full) setDetail(full);
    setDetailLoading(false);
  };

  return (
    <>
      <PageHeader title="المرشدون" description="مراجعة طلبات المرشدين السياحيين واعتمادها." />

      <Card>
        <Toolbar>
          <div className="overflow-x-auto">
            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "pending", label: "بانتظار المراجعة" },
                { value: "approved", label: "معتمدون" },
                { value: "rejected", label: "مرفوضون" },
                { value: "all", label: "الكل" },
              ]}
            />
          </div>
          <Select
            value={availableFilter}
            onChange={(e) => {
              setAvailableFilter(e.target.value);
              setPage(1);
            }}
            className="sm:w-40"
            aria-label="التوفر"
          >
            <option value="">أي توفر</option>
            <option value="1">متاح</option>
            <option value="0">غير متاح</option>
          </Select>
        </Toolbar>

        {loading ? (
          <TableSkeleton rows={6} cols={4} />
        ) : guides.length === 0 ? (
          <EmptyState
            icon={<GuidesIcon />}
            title={statusFilter === "pending" ? "لا توجد طلبات معلقة" : "لا توجد نتائج"}
            description={statusFilter === "pending" ? "كل الطلبات تمت مراجعتها." : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th>المرشد</th>
                  <th>اللغات</th>
                  <th>الرخصة</th>
                  <th>الحالة</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {guides.map((g) => {
                  const st = guideStatus(g.status);
                  const busy = processingId === g.public_id;
                  return (
                    <tr key={g.public_id}>
                      <td>
                        <button onClick={() => openDetail(g)} className="flex cursor-pointer items-center gap-3 text-start">
                          <Avatar name={g.user?.name} seed={g.public_id} />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-zinc-900 hover:text-brand-700">{g.user?.name || "بدون اسم"}</div>
                            <div className="ltr truncate text-start text-xs tabular-nums text-zinc-500">{g.user?.phone || "—"}</div>
                          </div>
                        </button>
                      </td>
                      <td className="text-[13px] text-zinc-600">{g.languages?.length ? g.languages.join("، ") : "—"}</td>
                      <td className="ltr text-start font-mono text-xs text-zinc-600">{g.license_number || "—"}</td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={st.tone} dot>
                            {st.label}
                          </Badge>
                          {g.available === false && <span className="text-xs text-zinc-400">غير متاح</span>}
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          {g.status !== "approved" && (
                            <Button size="sm" variant="primary" icon={<CheckIcon />} loading={busy} onClick={() => review(g, "approved")}>
                              اعتماد
                            </Button>
                          )}
                          {g.status !== "rejected" && (
                            <Button size="sm" variant="ghost" disabled={busy} onClick={() => review(g, "rejected")}>
                              {g.status === "approved" ? "إلغاء الاعتماد" : "رفض"}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          lastPage={lastPage}
          total={total}
          hasPrev={page > 1}
          hasNext={page < lastPage}
          onPrev={() => setPage((p) => p - 1)}
          onNext={() => setPage((p) => p + 1)}
        />
      </Card>

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="ملف المرشد"
        footer={
          detail && (
            <>
              {detail.status !== "rejected" && (
                <Button variant="ghost" icon={<XIcon />} disabled={processingId === detail.public_id} onClick={() => review(detail, "rejected")}>
                  {detail.status === "approved" ? "إلغاء الاعتماد" : "رفض"}
                </Button>
              )}
              {detail.status !== "approved" && (
                <Button variant="primary" icon={<CheckIcon />} loading={processingId === detail.public_id} onClick={() => review(detail, "approved")}>
                  اعتماد
                </Button>
              )}
            </>
          )
        }
      >
        {detail && (
          <>
            <div className="mb-4 flex items-center gap-3">
              <Avatar name={detail.user?.name} seed={detail.public_id} size="lg" />
              <div className="min-w-0">
                <div className="truncate text-base font-semibold text-zinc-900">{detail.user?.name || "بدون اسم"}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone={guideStatus(detail.status).tone} dot>
                    {guideStatus(detail.status).label}
                  </Badge>
                  {detail.available !== undefined && <Badge>{detail.available ? "متاح" : "غير متاح"}</Badge>}
                </div>
              </div>
            </div>
            {detailLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : (
              <>
                {detail.bio && <p className="mb-3 text-sm leading-relaxed text-zinc-600">{detail.bio}</p>}
                <DetailList>
                  <DetailRow label="الهاتف">
                    <span className="ltr tabular-nums">{detail.user?.phone || "—"}</span>
                  </DetailRow>
                  <DetailRow label="رقم الرخصة">
                    <span className="ltr font-mono text-[13px]">{detail.license_number || "—"}</span>
                  </DetailRow>
                  <DetailRow label="اللغات">{detail.languages?.length ? detail.languages.join("، ") : "—"}</DetailRow>
                  {typeof detail.rating === "number" && <DetailRow label="التقييم">{Number(detail.rating).toFixed(1)} / 5</DetailRow>}
                  {detail.created_at && <DetailRow label="تاريخ الطلب">{formatDate(detail.created_at)}</DetailRow>}
                  <DetailRow label="المعرف">
                    <IdText value={detail.public_id} full />
                  </DetailRow>
                </DetailList>
              </>
            )}
          </>
        )}
      </Modal>
    </>
  );
}
