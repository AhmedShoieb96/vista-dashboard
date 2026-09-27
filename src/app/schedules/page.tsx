"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Trip, Group, ScheduleItem } from "@/types";
import {
  ScheduleIcon,
  PlusIcon,
  TrashIcon,
  EditIcon,
  MapPinIcon,
  ClockIcon,
  RefreshIcon,
  XIcon,
  CopyIcon,
  EyeIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

function SchedulesContent() {
  const searchParams = useSearchParams();
  const urlTripId = searchParams.get("trip_id");
  const urlGroupId = searchParams.get("group_id");

  const { success, error: toastError, info } = useToast();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>(urlTripId || "");
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string>(urlGroupId || "");
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [startsAt, setStartsAt] = useState("2026-11-01T08:00");
  const [endsAt, setEndsAt] = useState("2026-11-01T09:00");
  const [locationName, setLocationName] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Load Trips
  useEffect(() => {
    api.getTrips().then((data) => {
      setTrips(data || []);
      if (!selectedTripId && data && data.length > 0) {
        setSelectedTripId(data[0].public_id);
      }
    });
  }, [selectedTripId]);

  // Load Groups when Trip changes
  useEffect(() => {
    if (!selectedTripId) return;
    api.getTripGroups(selectedTripId).then((gList) => {
      setGroups(gList || []);
      if (urlGroupId && gList?.some((g) => g.public_id === urlGroupId)) {
        setSelectedGroupId(urlGroupId);
      } else if (gList && gList.length > 0) {
        setSelectedGroupId(gList[0].public_id);
      } else {
        setSelectedGroupId("");
        setScheduleItems([]);
      }
    });
  }, [selectedTripId, urlGroupId]);

  // Load Schedule Items when Group changes (GET /groups/{group_id}/schedule)
  const loadSchedule = async (groupId: string) => {
    if (!groupId) return;
    setLoading(true);
    try {
      const items = await api.getGroupSchedule(groupId);
      // Sort ascending by sort_order
      const sorted = (items || []).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      setScheduleItems(sorted);
    } catch {
      toastError("تعذر تحميل جدول المزارات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedGroupId) {
      loadSchedule(selectedGroupId);
    }
  }, [selectedGroupId]);

  const openCreateModal = (preset?: { title: string; desc: string; loc: string; starts: string; ends: string }) => {
    setEditingItem(null);
    if (preset) {
      setTitle(preset.title);
      setDesc(preset.desc);
      setLocationName(preset.loc);
      setStartsAt(preset.starts);
      setEndsAt(preset.ends);
    } else {
      setTitle("Breakfast");
      setDesc("Morning meal");
      setLocationName("Hotel");
      setStartsAt("2026-11-01T08:00");
      setEndsAt("2026-11-01T09:00");
    }
    setSortOrder(scheduleItems.length);
    setModalOpen(true);
  };

  const openEditModal = (item: ScheduleItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setDesc(item.description || "");
    setLocationName(item.location_name || "");
    setStartsAt(item.starts_at ? item.starts_at.slice(0, 16) : "2026-11-01T08:00");
    setEndsAt(item.ends_at ? item.ends_at.slice(0, 16) : "2026-11-01T09:00");
    setSortOrder(item.sort_order ?? 0);
    setModalOpen(true);
  };

  const formatIsoString = (dtString: string) => {
    try {
      return new Date(dtString).toISOString();
    } catch {
      return dtString;
    }
  };

  // Submit Create or Update (POST /groups/{id}/schedule OR PATCH /groups/{id}/schedule/{schedule_id})
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroupId) {
      toastError("يرجى اختيار مجموعة أولاً");
      return;
    }
    if (!title.trim()) {
      toastError("يرجى كتابة عنوان النشاط");
      return;
    }

    setSubmitting(true);
    if (editingItem) {
      // PATCH /groups/{group_id}/schedule/{schedule_id}
      const res = await api.updateScheduleItem(selectedGroupId, editingItem.public_id, {
        title: title.trim(),
        description: desc.trim(),
        location_name: locationName.trim(),
        starts_at: formatIsoString(startsAt),
        ends_at: formatIsoString(endsAt),
        sort_order: Number(sortOrder),
      });

      if (res.error) {
        toastError(res.error);
      } else {
        success("تم تعديل المزار بنجاح");
        setModalOpen(false);
        loadSchedule(selectedGroupId);
      }
    } else {
      // POST /groups/{group_id}/schedule
      const res = await api.createScheduleItem(selectedGroupId, {
        title: title.trim(),
        description: desc.trim(),
        location_name: locationName.trim(),
        starts_at: formatIsoString(startsAt),
        ends_at: formatIsoString(endsAt),
        sort_order: Number(sortOrder),
      });

      if (res.error) {
        toastError(res.error);
      } else {
        success("تمت إضافة الفعالية إلى جدول الرحلة بنجاح!");
        setModalOpen(false);
        loadSchedule(selectedGroupId);
      }
    }
    setSubmitting(false);
  };

  // Delete Schedule Item (DELETE /groups/{group_id}/schedule/{schedule_id})
  const handleDelete = async (itemId: string, itemTitle: string) => {
    if (!confirm(`هل أنت متأكد من حذف "${itemTitle}" من الجدول؟`)) return;
    const res = await api.deleteScheduleItem(selectedGroupId, itemId);
    if (res.error) {
      toastError(res.error);
    } else {
      success("تم الحذف من الجدول بنجاح");
      loadSchedule(selectedGroupId);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    info(`تم نسخ ${label} إلى الحافظة`);
  };

  const currentGroup = groups.find((g) => g.public_id === selectedGroupId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <ScheduleIcon className="w-6 h-6 text-[#FD8504]" />
            <span>جدول المزارات والأنشطة اليومية (Admin Group Schedule)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            إدارة مواعيد البرنامج اليومي (وجبات، معارض، جولات مصانع، وزيارات) الظاهرة للمسافرين وتطبيق الموبايل.
          </p>
        </div>

        <button
          onClick={() => openCreateModal()}
          disabled={!selectedGroupId}
          className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>إضافة موعد / مزار جديد</span>
        </button>
      </div>

      {/* Selectors Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 items-center">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">الرحلة السياحية (Trip):</label>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            {trips.length === 0 && <option value="">لا توجد رحلات مضافة</option>}
            {trips.map((t) => (
              <option key={t.public_id} value={t.public_id}>
                {t.title} ({t.country})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">مجموعة السفر (Group):</label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            disabled={groups.length === 0}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white disabled:opacity-50"
          >
            {groups.length === 0 && <option value="">لا توجد مجموعات تابعة</option>}
            {groups.map((g) => (
              <option key={g.public_id} value={g.public_id}>
                {g.name} (حد أقصى: {g.max_members})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-4">
          {currentGroup && (
            <span className="text-[11px] font-mono text-slate-500 truncate">
              Group ID: {currentGroup.public_id.slice(0, 10)}...
            </span>
          )}
          <button
            onClick={() => loadSchedule(selectedGroupId)}
            disabled={!selectedGroupId}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition cursor-pointer disabled:opacity-50"
            title="تحديث الجدول"
          >
            <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
          </button>
        </div>
      </div>

      {/* Schedule Items Timeline */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري تحميل الجدول الزمني...</span>
        </div>
      ) : scheduleItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <ScheduleIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد مواعيد مضافة في هذا الجدول</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            يمكنك جدولة أول نشاط سياحي للمسافرين وتحديد الموقع والتوقيت وترتيب الفعالية.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              onClick={() =>
                openCreateModal({
                  title: "Breakfast",
                  desc: "Morning meal",
                  loc: "Hotel Restaurant",
                  starts: "2026-11-01T08:00",
                  ends: "2026-11-01T09:00",
                })
              }
              disabled={!selectedGroupId}
              className="btn-vista-primary px-4 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-2 disabled:opacity-50 shadow-sm cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
              <span>إضافة فطور الصباح (Breakfast)</span>
            </button>
            <button
              onClick={() =>
                openCreateModal({
                  title: "Canton Fair Visit",
                  desc: "China Import and Export Fair Complex - Trade meeting",
                  loc: "Canton Fair Complex, Guangzhou",
                  starts: "2026-11-01T10:00",
                  ends: "2026-11-01T16:00",
                })
              }
              disabled={!selectedGroupId}
              className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <PlusIcon className="w-4 h-4" />
              <span>إضافة زيارة معرض كانتون</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative border-r-2 border-slate-200 pr-6 space-y-4 mr-3">
          {scheduleItems.map((item) => (
            <div key={item.public_id} className="relative group">
              {/* Timeline Point */}
              <div className="absolute -right-[31px] top-4 w-4 h-4 rounded-full bg-white border-2 border-[#FD8504] group-hover:scale-125 transition-transform shadow-xs" />

              <div className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-[#FD8504]/50 shadow-xs transition">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">{item.title}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-50 text-[#FD8504] border border-orange-200 font-bold">
                        ترتيب #{item.sort_order ?? 0}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        ID: {item.public_id.slice(0, 10)}...
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">
                      {item.description || "بدون تفاصيل إضافية."}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-2 font-medium">
                      <span className="flex items-center gap-1 font-mono text-slate-700">
                        <ClockIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                        <span>{new Date(item.starts_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        <span>-</span>
                        <span>{new Date(item.ends_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </span>

                      {item.location_name && (
                        <span className="flex items-center gap-1 text-slate-700">
                          <MapPinIcon className="w-3.5 h-3.5 text-amber-500" />
                          <span>{item.location_name}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => copyToClipboard(item.public_id, "معرف الفعالية")}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                      title="نسخ المعرف (Schedule ID)"
                    >
                      <CopyIcon className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#FD8504] hover:bg-orange-50 transition cursor-pointer"
                      title="تعديل (Update Schedule Item)"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDelete(item.public_id, item.title)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="حذف (Delete Schedule Item)"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Dialog (Create & Update) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ScheduleIcon className="w-5 h-5 text-[#FD8504]" />
                <span>{editingItem ? "تعديل الفعالية (Update Schedule Item)" : "إضافة موعد أو مزار (Create Schedule Item)"}</span>
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  عنوان النشاط (Title) *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: Breakfast أو زيارة مصنع الإلكترونيات"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الموقع أو اسم المكان (Location Name)
                </label>
                <input
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="مثال: Hotel Restaurant أو Canton Fair Hall 3"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">وقت البدء (Starts At) *</label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">وقت الانتهاء (Ends At) *</label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الترتيب (Sort Order) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="999"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">الوصف (Description)</label>
                  <textarea
                    rows={1}
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder="ملاحظات وتفاصيل..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-xs bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-vista-primary px-5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  <span>{editingItem ? "حفظ التعديل" : "إضافة إلى الجدول"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SchedulesPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-xs text-slate-500">جاري تحميل صفحة الجدول...</div>}>
      <SchedulesContent />
    </Suspense>
  );
}
