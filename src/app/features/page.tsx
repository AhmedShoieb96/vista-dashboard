"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { FeatureDefinition } from "@/types";
import {
  FeaturesIcon,
  RefreshIcon,
  EditIcon,
  CheckIcon,
  XIcon,
  SparklesIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function FeaturesPage() {
  const { success, error: toastError } = useToast();
  const [features, setFeatures] = useState<FeatureDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Feature Modal
  const [editingFeature, setEditingFeature] = useState<FeatureDefinition | null>(null);
  const [dailyLimit, setDailyLimit] = useState<string>("5");
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadFeatures = async () => {
    setLoading(true);
    try {
      const data = await api.getFeatures();
      setFeatures(data || []);
    } catch {
      toastError("تعذر تحميل كتالوج الحصص");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeatures();
  }, []);

  const openEditModal = (f: FeatureDefinition) => {
    setEditingFeature(f);
    setIsUnlimited(f.unlimited);
    setIsEnabled(f.enabled);
    setDailyLimit(f.default_daily_limit !== null ? String(f.default_daily_limit) : "5");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFeature) return;

    setSubmitting(true);
    const res = await api.updateFeatureDefault(editingFeature.key, {
      enabled: isEnabled,
      daily_limit: isUnlimited ? null : Number(dailyLimit),
    });
    setSubmitting(false);

    if (res.error) {
      toastError(res.error);
    } else {
      success(`تم تحديث إعدادات حصة ${editingFeature.name} بنجاح!`);
      setEditingFeature(null);
      loadFeatures();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <FeaturesIcon className="w-6 h-6 text-[#FD8504]" />
            <span>إدارة الحصص والحدود اليومية (Feature Limits Catalog)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            التحكم المركزي في معدل استهلاك الخدمات (Rate Limits) لجميع المستخدمين: الترجمة الفورية، الخرائط، وتراخيص الشات.
          </p>
        </div>

        <button
          onClick={loadFeatures}
          className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition"
          title="تحديث"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
        </button>
      </div>

      {/* Catalog Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
            <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold">جاري تحميل كتالوج الخدمات...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-bold">الخدمة / Feature</th>
                  <th className="px-5 py-3.5 font-bold">المفتاح البرمجي</th>
                  <th className="px-5 py-3.5 font-bold">الحد اليومي الافتراضي</th>
                  <th className="px-5 py-3.5 font-bold">الحالة</th>
                  <th className="px-5 py-3.5 font-bold">الإلزام الصارم (Hard Enforceable)</th>
                  <th className="px-5 py-3.5 font-bold text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {features.map((f) => (
                  <tr key={f.key} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-4">
                      <div className="font-extrabold text-slate-900 text-xs">{f.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{f.description}</div>
                    </td>

                    <td className="px-5 py-4 font-mono text-[11px] text-[#FD8504] font-semibold">
                      {f.key}
                    </td>

                    <td className="px-5 py-4">
                      {f.unlimited ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                          <SparklesIcon className="w-3.5 h-3.5" />
                          <span>غير محدود (Unlimited)</span>
                        </span>
                      ) : (
                        <span className="font-mono font-bold text-slate-800 text-xs">
                          {f.default_daily_limit} طلب/يوم
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      {f.enabled ? (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          مفعلة (Enabled)
                        </span>
                      ) : (
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          معطلة (Disabled)
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-slate-700 font-medium">
                      {f.hard_enforceable ? (
                        <span className="text-emerald-700 text-xs font-semibold flex items-center gap-1">
                          <CheckIcon className="w-3.5 h-3.5" />
                          <span>نعم (يمنع التجاوز)</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">لا</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => openEditModal(f)}
                        className="btn-vista-primary px-3 py-1.5 rounded-xl font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                      >
                        <EditIcon className="w-3.5 h-3.5" />
                        <span>تعديل الحد</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FeaturesIcon className="w-5 h-5 text-[#FD8504]" />
                  <span>تعديل كوتا: {editingFeature.name}</span>
                </h3>
                <span className="text-[10px] font-mono text-slate-500 font-medium">{editingFeature.key}</span>
              </div>
              <button
                onClick={() => setEditingFeature(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="w-4 h-4 rounded text-[#FD8504] focus:ring-[#FD8504] border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-800">تفعيل الخدمة (Enabled)</span>
                </label>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isUnlimited}
                    onChange={(e) => setIsUnlimited(e.target.checked)}
                    className="w-4 h-4 rounded text-[#FD8504] focus:ring-[#FD8504] border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-800">غير محدود لجميع المستخدمين (Unlimited)</span>
                </label>
              </div>

              {!isUnlimited && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    الحد اليومي الافتراضي (طلبات في اليوم) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    required
                  />
                </div>
              )}

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingFeature(null)}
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
                  <span>حفظ التعديل</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
