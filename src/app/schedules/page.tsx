"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Trip, Group, ScheduleItem } from "@/types";
import { ScheduleIcon, PlusIcon, TrashIcon, EditIcon, MapPinIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { formatDayHeading, formatTime } from "@/lib/format";

/** "2026-11-01T08:00:00Z" -> local "2026-11-01T10:00" for datetime-local inputs. */
function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso.slice(0, 16);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(local: string): string {
  const d = new Date(local);
  return isNaN(d.getTime()) ? local : d.toISOString();
}

const emptyForm = { title: "", description: "", location: "", startsAt: "", endsAt: "", sortOrder: 0 };

function SchedulesContent() {
  const searchParams = useSearchParams();
  const urlTripId = searchParams.get("trip_id");
  const urlGroupId = searchParams.get("group_id");

  const { success, error: toastError } = useToast();
  const { confirm } = useConfirm();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState(urlTripId || "");
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState(urlGroupId || "");
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.getTrips().then((data) => {
      setTrips(data || []);
      setSelectedTripId((cur) => cur || data?.[0]?.public_id || "");
      if (!data?.length) setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!selectedTripId) return;
    api.getTripGroups(selectedTripId).then((list) => {
      setGroups(list || []);
      setSelectedGroupId((cur) => {
        if (cur && list?.some((g) => g.public_id === cur)) return cur;
        if (urlGroupId && list?.some((g) => g.public_id === urlGroupId)) return urlGroupId;
        return list?.[0]?.public_id || "";
      });
      if (!list?.length) {
        setItems([]);
        setLoading(false);
      }
    });
  }, [selectedTripId, urlGroupId]);

  const loadSchedule = useCallback(
    async (groupId: string) => {
      if (!groupId) return;
      setLoading(true);
      try {
        setItems((await api.getGroupSchedule(groupId)) || []);
      } catch {
        toastError("تعذر تحميل الجدول");
      } finally {
        setLoading(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    if (!selectedGroupId) return;
    const t = window.setTimeout(() => loadSchedule(selectedGroupId), 0);
    return () => window.clearTimeout(t);
  }, [selectedGroupId, loadSchedule]);

  const days = useMemo(() => {
    const sorted = [...items].sort((a, b) => {
      const d = new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
      return d !== 0 ? d : (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });
    const map = new Map<string, ScheduleItem[]>();
    sorted.forEach((it) => {
      const key = toLocalInput(it.starts_at).slice(0, 10) || "unknown";
      map.set(key, [...(map.get(key) || []), it]);
    });
    return Array.from(map.entries());
  }, [items]);

  const openCreate = () => {
    setEditingItem(null);
    const last = days.at(-1)?.[1].at(-1);
    const start = last ? toLocalInput(last.ends_at) : "";
    setForm({ ...emptyForm, startsAt: start, endsAt: start, sortOrder: items.length });
    setModalOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      description: item.description || "",
      location: item.location_name || "",
      startsAt: toLocalInput(item.starts_at),
      endsAt: toLocalInput(item.ends_at),
      sortOrder: item.sort_order ?? 0,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startsAt || !form.endsAt) return toastError("أكمل الحقول المطلوبة.");
    if (form.endsAt < form.startsAt) return toastError("وقت الانتهاء يجب أن يكون بعد وقت البدء.");
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      location_name: form.location.trim(),
      starts_at: toIso(form.startsAt),
      ends_at: toIso(form.endsAt),
      sort_order: Number(form.sortOrder),
    };
    setSubmitting(true);
    const res = editingItem
      ? await api.updateScheduleItem(selectedGroupId, editingItem.public_id, payload)
      : await api.createScheduleItem(selectedGroupId, payload);
    setSubmitting(false);
    if (res.error) return toastError(res.error);
    success(editingItem ? "تم حفظ التعديلات" : "تمت إضافة النشاط");
    setModalOpen(false);
    loadSchedule(selectedGroupId);
  };

  const handleDelete = async (item: ScheduleItem) => {
    const ok = await confirm({
      title: "حذف النشاط؟",
      description: `سيتم حذف "${item.title}" من الجدول.`,
      confirmLabel: "حذف",
      tone: "danger",
    });
    if (!ok) return;
    const res = await api.deleteScheduleItem(selectedGroupId, item.public_id);
    if (res.error) return toastError(res.error);
    success("تم حذف النشاط");
    setItems((list) => list.filter((x) => x.public_id !== item.public_id));
  };

  return (
    <>
      <PageHeader
        title="جداول الأنشطة"
        description="البرنامج اليومي لكل مجموعة كما يظهر للمسافرين في التطبيق."
        actions={
          <Button variant="primary" icon={<PlusIcon />} onClick={openCreate} disabled={!selectedGroupId}>
            نشاط جديد
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-3xl">
        <Field label="الرحلة">
          <Select value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)} disabled={!trips.length}>
            {!trips.length && <option value="">لا توجد رحلات</option>}
            {trips.map((t) => (
              <option key={t.public_id} value={t.public_id}>
                {t.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="المجموعة">
          <Select value={selectedGroupId} onChange={(e) => setSelectedGroupId(e.target.value)} disabled={!groups.length}>
            {!groups.length && <option value="">لا توجد مجموعات</option>}
            {groups.map((g) => (
              <option key={g.public_id} value={g.public_id}>
                {g.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {loading ? (
        <Card className="space-y-4 p-5">
          <Skeleton className="h-4 w-40" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-6">
              <Skeleton className="h-4 w-20" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </Card>
      ) : !selectedGroupId ? (
        <Card>
          <EmptyState icon={<ScheduleIcon />} title="اختر مجموعة" description="الجداول مرتبطة بمجموعة داخل رحلة." />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ScheduleIcon />}
            title="الجدول فارغ"
            description="أضف أول نشاط بموعده ومكانه."
            action={
              <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={openCreate}>
                نشاط جديد
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {days.map(([day, dayItems]) => (
            <section key={day}>
              <h2 className="mb-2 text-[13px] font-medium text-zinc-500">{formatDayHeading(dayItems[0].starts_at)}</h2>
              <Card className="divide-y divide-zinc-100">
                {dayItems.map((item) => (
                  <div key={item.public_id} className="group flex gap-4 px-4 py-3.5 sm:gap-6 sm:px-5">
                    <div className="w-20 shrink-0 pt-0.5 text-[13px] tabular-nums text-zinc-500 sm:w-28">
                      <div className="font-medium text-zinc-900">{formatTime(item.starts_at)}</div>
                      <div>{formatTime(item.ends_at)}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-zinc-900">{item.title}</div>
                      {item.location_name && (
                        <div className="mt-0.5 flex items-center gap-1 text-[13px] text-zinc-500">
                          <MapPinIcon className="size-3.5 shrink-0" />
                          <span className="truncate">{item.location_name}</span>
                        </div>
                      )}
                      {item.description && <p className="mt-1 text-[13px] leading-relaxed text-zinc-600">{item.description}</p>}
                    </div>
                    <div className="flex shrink-0 items-start gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <IconButton label="تعديل" size="sm" onClick={() => openEdit(item)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton label="حذف" size="sm" tone="danger" onClick={() => handleDelete(item)}>
                        <TrashIcon />
                      </IconButton>
                    </div>
                  </div>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? "تعديل النشاط" : "نشاط جديد"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit" form="schedule-form" loading={submitting}>
              {editingItem ? "حفظ" : "إضافة"}
            </Button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={handleSubmit} className="space-y-4">
          <Field label="العنوان" required>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثال: زيارة معرض كانتون" required />
          </Field>
          <Field label="المكان">
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="يبدأ" required>
              <Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
            </Field>
            <Field label="ينتهي" required>
              <Input
                type="datetime-local"
                value={form.endsAt}
                min={form.startsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                required
              />
            </Field>
          </div>
          <Field label="ملاحظات">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="الترتيب" hint="يُستخدم عند تساوي وقت البدء.">
            <Input
              type="number"
              min={0}
              max={999}
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              className="max-w-24"
            />
          </Field>
        </form>
      </Modal>
    </>
  );
}

export default function SchedulesPage() {
  return (
    <Suspense fallback={null}>
      <SchedulesContent />
    </Suspense>
  );
}
