"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Trip } from "@/types";
import { TripsIcon, PlusIcon, SearchIcon, EditIcon, TrashIcon, GroupsIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Segmented,
  Select,
  TableSkeleton,
  Textarea,
  Toolbar,
} from "@/components/ui";
import { TRIP_STATUS, tripStatus } from "@/lib/labels";
import { formatDate } from "@/lib/format";

type StatusFilter = "all" | "upcoming" | "active" | "completed" | "cancelled";

const emptyForm = {
  title: "",
  description: "",
  country: "China",
  startDate: "",
  endDate: "",
  status: "upcoming",
  timezone: "Asia/Shanghai",
  cities: "",
};

export default function TripsPage() {
  const { success, error: toastError } = useToast();
  const { confirm } = useConfirm();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const loadTrips = useCallback(async () => {
    setLoading(true);
    try {
      setTrips((await api.getTrips()) || []);
    } catch {
      toastError("تعذر تحميل الرحلات");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    const t = window.setTimeout(loadTrips, 0);
    return () => window.clearTimeout(t);
  }, [loadTrips]);

  const openCreate = () => {
    setEditingTrip(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (t: Trip) => {
    setEditingTrip(t);
    setForm({
      title: t.title,
      description: t.description || "",
      country: t.country || "China",
      startDate: t.start_date?.slice(0, 10) || "",
      endDate: t.end_date?.slice(0, 10) || "",
      status: t.status,
      timezone: t.timezone || "Asia/Shanghai",
      cities: t.cities?.map((c) => c.name).join(", ") || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startDate || !form.endDate) {
      toastError("أكمل الحقول المطلوبة.");
      return;
    }
    if (form.endDate < form.startDate) {
      toastError("تاريخ الانتهاء يجب أن يكون بعد تاريخ البدء.");
      return;
    }
    const cities = form.cities
      .split(/[,،]/)
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({ name }));

    setSubmitting(true);
    if (editingTrip) {
      const res = await api.updateTrip(editingTrip.public_id, {
        title: form.title.trim(),
        description: form.description.trim(),
        cities,
        start_date: form.startDate,
        end_date: form.endDate,
      });
      let err = res.error;
      if (!err && form.status !== editingTrip.status) {
        err = (await api.updateTripStatus(editingTrip.public_id, form.status)).error;
      }
      setSubmitting(false);
      if (err) return toastError(err);
      success("تم حفظ التعديلات");
    } else {
      const res = await api.createTrip({
        title: form.title.trim(),
        description: form.description.trim(),
        country: form.country.trim(),
        start_date: form.startDate,
        end_date: form.endDate,
        status: form.status,
        timezone: form.timezone.trim(),
        cities,
      });
      setSubmitting(false);
      if (res.error) return toastError(res.error);
      success("تم إنشاء الرحلة");
    }
    setModalOpen(false);
    loadTrips();
  };

  const handleDelete = async (trip: Trip) => {
    const ok = await confirm({
      title: "حذف الرحلة؟",
      description: `سيتم حذف "${trip.title}" نهائياً. لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: "حذف",
      tone: "danger",
    });
    if (!ok) return;
    const res = await api.deleteTrip(trip.public_id);
    if (res.error) return toastError(res.error);
    success("تم حذف الرحلة");
    setTrips((list) => list.filter((t) => t.public_id !== trip.public_id));
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: trips.length };
    trips.forEach((t) => (c[t.status] = (c[t.status] || 0) + 1));
    return c;
  }, [trips]);

  const filtered = trips.filter((t) => {
    const q = search.trim().toLowerCase();
    const matches =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.country?.toLowerCase().includes(q) ||
      t.cities?.some((c) => c.name.toLowerCase().includes(q));
    return matches && (statusFilter === "all" || t.status === statusFilter);
  });

  return (
    <>
      <PageHeader
        title="الرحلات"
        description="الرحلات المنظمة ومدنها ومواعيدها."
        actions={
          <Button variant="primary" icon={<PlusIcon />} onClick={openCreate}>
            رحلة جديدة
          </Button>
        }
      />

      <Card>
        <Toolbar>
          <div className="relative w-full sm:max-w-xs">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو المدينة"
              className="ps-9"
            />
          </div>
          <div className="overflow-x-auto">
            <Segmented<StatusFilter>
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "الكل", count: counts.all },
                ...(Object.keys(TRIP_STATUS) as StatusFilter[]).map((k) => ({
                  value: k,
                  label: TRIP_STATUS[k].label,
                  count: counts[k] || 0,
                })),
              ]}
            />
          </div>
        </Toolbar>

        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : filtered.length === 0 ? (
          trips.length === 0 ? (
            <EmptyState
              icon={<TripsIcon />}
              title="لا توجد رحلات بعد"
              description="أنشئ أول رحلة لتتمكن من إضافة المجموعات وجداول الأنشطة."
              action={
                <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={openCreate}>
                  رحلة جديدة
                </Button>
              }
            />
          ) : (
            <EmptyState icon={<SearchIcon />} title="لا توجد نتائج" description="جرّب كلمة بحث أو حالة مختلفة." />
          )
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[640px]">
              <thead>
                <tr>
                  <th>الرحلة</th>
                  <th>المدة</th>
                  <th>الحالة</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((trip) => {
                  const st = tripStatus(trip.status);
                  return (
                    <tr key={trip.public_id}>
                      <td className="max-w-sm">
                        <div className="truncate font-medium text-zinc-900">{trip.title}</div>
                        <div className="mt-0.5 truncate text-[13px] text-zinc-500">
                          {trip.cities?.length ? trip.cities.map((c) => c.name).join("، ") : trip.country}
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[13px] text-zinc-600 tabular-nums">
                        {formatDate(trip.start_date)} – {formatDate(trip.end_date)}
                      </td>
                      <td>
                        <Badge tone={st.tone} dot>
                          {st.label}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-0.5">
                          <Link
                            href={`/groups?trip_id=${trip.public_id}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                          >
                            <GroupsIcon className="size-4" />
                            المجموعات
                          </Link>
                          <IconButton label="تعديل" onClick={() => openEdit(trip)}>
                            <EditIcon />
                          </IconButton>
                          <IconButton label="حذف" tone="danger" onClick={() => handleDelete(trip)}>
                            <TrashIcon />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTrip ? "تعديل الرحلة" : "رحلة جديدة"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit" form="trip-form" loading={submitting}>
              {editingTrip ? "حفظ" : "إنشاء"}
            </Button>
          </>
        }
      >
        <form id="trip-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="اسم الرحلة" required>
            <Input value={form.title} onChange={set("title")} placeholder="مثال: جولة معارض قوانغتشو" required />
          </Field>
          <Field label="الوصف">
            <Textarea rows={2} value={form.description} onChange={set("description")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="تاريخ البدء" required>
              <Input type="date" value={form.startDate} onChange={set("startDate")} required />
            </Field>
            <Field label="تاريخ الانتهاء" required>
              <Input type="date" value={form.endDate} min={form.startDate} onChange={set("endDate")} required />
            </Field>
          </div>
          <Field label="المدن" hint="افصل بين المدن بفاصلة.">
            <Input dir="ltr" value={form.cities} onChange={set("cities")} placeholder="Shanghai, Guangzhou" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="الحالة">
              <Select value={form.status} onChange={set("status")}>
                {Object.entries(TRIP_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
            {!editingTrip && (
              <Field label="المنطقة الزمنية">
                <Input dir="ltr" value={form.timezone} onChange={set("timezone")} />
              </Field>
            )}
          </div>
          {!editingTrip && (
            <Field label="الدولة">
              <Input dir="ltr" value={form.country} onChange={set("country")} />
            </Field>
          )}
        </form>
      </Modal>
    </>
  );
}
