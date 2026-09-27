"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Trip } from "@/types";
import {
  TripsIcon,
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  MapPinIcon,
  CalendarIcon,
  RefreshIcon,
  GroupsIcon,
  XIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function TripsPage() {
  const { success, error: toastError } = useToast();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [country, setCountry] = useState("China");
  const [startDate, setStartDate] = useState("2026-11-01");
  const [endDate, setEndDate] = useState("2026-11-10");
  const [status, setStatus] = useState("upcoming");
  const [timezone, setTimezone] = useState("Asia/Shanghai");
  const [citiesInput, setCitiesInput] = useState("Shanghai, Guangzhou, Shenzhen");

  const loadTrips = async () => {
    setLoading(true);
    try {
      const data = await api.getTrips();
      setTrips(data || []);
    } catch {
      toastError("تعذر تحميل الرحلات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const openCreateModal = () => {
    setEditingTrip(null);
    setTitle("جولة الصين التجارية 2026");
    setDescription("زيارة كبرى المعارض والأسواق في شانغهاي وقوانغتشو وشنتشن.");
    setCountry("China");
    setStartDate("2026-11-01");
    setEndDate("2026-11-10");
    setStatus("upcoming");
    setTimezone("Asia/Shanghai");
    setCitiesInput("Shanghai, Guangzhou, Shenzhen");
    setModalOpen(true);
  };

  const openEditModal = (t: Trip) => {
    setEditingTrip(t);
    setTitle(t.title);
    setDescription(t.description || "");
    setCountry(t.country || "China");
    setStartDate(t.start_date);
    setEndDate(t.end_date);
    setStatus(t.status);
    setTimezone(t.timezone || "Asia/Shanghai");
    setCitiesInput(t.cities?.map((c) => c.name).join(", ") || "");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !startDate || !endDate) {
      toastError("يرجى ملء الحقول الإلزامية");
      return;
    }

    setSubmitting(true);
    const citiesArray = citiesInput
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
      .map((name) => ({ name }));

    if (editingTrip) {
      const res = await api.updateTrip(editingTrip.public_id, {
        title,
        description,
        cities: citiesArray,
        start_date: startDate,
        end_date: endDate,
      });

      if (res.error) {
        toastError(res.error);
      } else {
        success("تم تعديل الرحلة بنجاح!");
        setModalOpen(false);
        loadTrips();
      }
    } else {
      const res = await api.createTrip({
        title,
        description,
        country,
        start_date: startDate,
        end_date: endDate,
        status,
        timezone,
        cities: citiesArray,
      });

      if (res.error) {
        toastError(res.error);
      } else {
        success("تم إنشاء الرحلة السياحية بنجاح!");
        setModalOpen(false);
        loadTrips();
      }
    }
    setSubmitting(false);
  };

  const handleDelete = async (id: string, tripTitle: string) => {
    if (!confirm(`هل أنت متأكد من رغبتك في حذف رحلة "${tripTitle}"؟`)) return;

    const res = await api.deleteTrip(id);
    if (res.error) {
      toastError(res.error);
    } else {
      success("تم حذف الرحلة بنجاح");
      loadTrips();
    }
  };

  const handleStatusChange = async (trip: Trip, newStatus: string) => {
    const res = await api.updateTripStatus(trip.public_id, newStatus);
    if (res.error) {
      toastError(res.error);
    } else {
      success(`تم تغيير حالة الرحلة إلى ${newStatus}`);
      loadTrips();
    }
  };

  const filteredTrips = trips.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.country.toLowerCase().includes(search.toLowerCase()) ||
      t.cities?.some((c) => c.name.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <TripsIcon className="w-6 h-6 text-[#FD8504]" />
            <span>إدارة الرحلات السياحية (Trips)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            إنشاء الرحلات والجولات المنظمة في الصين وتحديد المجموعات والمدن المستهدفة.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>إضافة رحلة جديدة</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم الرحلة، الدولة، أو المدينة..."
            className="w-full pl-4 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-medium focus:outline-none focus:border-[#FD8504] focus:bg-white placeholder-slate-400"
          />
          <SearchIcon className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-600 shrink-0">الحالة:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            <option value="all">كل الحالات (All)</option>
            <option value="upcoming">قادمة (Upcoming)</option>
            <option value="active">جارية (Active)</option>
            <option value="completed">مكتملة (Completed)</option>
            <option value="cancelled">ملغاة (Cancelled)</option>
          </select>

          <button
            onClick={loadTrips}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition"
            title="تحديث"
          >
            <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
          </button>
        </div>
      </div>

      {/* Trips Cards / List */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري تحميل الرحلات من الخادم...</span>
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <TripsIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد رحلات مسجلة حتى الآن</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            قاعدة بيانات Staging طازجة، يمكنك إضافة رحلة تجريبية الآن بضغطة زر.
          </p>
          <button
            onClick={openCreateModal}
            className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>إنشاء أول رحلة</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTrips.map((trip) => (
            <div
              key={trip.public_id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-[#FD8504]/50 shadow-xs transition group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <select
                    value={trip.status}
                    onChange={(e) => handleStatusChange(trip, e.target.value)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FD8504] focus:outline-none cursor-pointer"
                  >
                    <option value="upcoming">قادمة (Upcoming)</option>
                    <option value="active">نشطة (Active)</option>
                    <option value="completed">مكتملة (Completed)</option>
                    <option value="cancelled">ملغاة (Cancelled)</option>
                  </select>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(trip)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                      title="تعديل"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(trip.public_id, trip.title)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      title="حذف"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#FD8504] transition">
                  {trip.title}
                </h3>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                  {trip.description || "لا يوجد وصف لهذه الرحلة بعد."}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {trip.cities?.map((city, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-semibold"
                    >
                      📍 {city.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                  <span>{trip.start_date} إلى {trip.end_date}</span>
                </span>
                <Link
                  href={`/groups?trip_id=${trip.public_id}`}
                  className="inline-flex items-center gap-1 text-[#FD8504] hover:text-[#e57500] font-bold transition"
                >
                  <GroupsIcon className="w-3.5 h-3.5" />
                  <span>المجموعات</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TripsIcon className="w-5 h-5 text-[#FD8504]" />
                <span>{editingTrip ? "تعديل بيانات الرحلة" : "إنشاء رحلة سياحية جديدة"}</span>
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  عنوان الرحلة / Trip Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: جولة معارض الصين وشنتشن"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الوصف / Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="تفاصيل الرحلة والأنشطة..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    تاريخ البدء / Start Date *
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    تاريخ الانتهاء / End Date *
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  المدن المستهدفة (مفصولة بفاصلة) / Cities *
                </label>
                <input
                  type="text"
                  value={citiesInput}
                  onChange={(e) => setCitiesInput(e.target.value)}
                  placeholder="Shanghai, Guangzhou, Beijing"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الحالة / Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  >
                    <option value="upcoming">قادمة (Upcoming)</option>
                    <option value="active">نشطة (Active)</option>
                    <option value="completed">مكتملة (Completed)</option>
                    <option value="cancelled">ملغاة (Cancelled)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    المنطقة الزمنية / Timezone
                  </label>
                  <input
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl font-semibold text-xs bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-vista-primary px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  {submitting && (
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  )}
                  <span>{editingTrip ? "حفظ التعديلات" : "إنشاء الرحلة"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
