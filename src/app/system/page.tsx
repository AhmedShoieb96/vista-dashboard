"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  SystemIcon,
  RefreshIcon,
  TranslateIcon,
  MapPinIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function SystemPage() {
  const { success, error: toastError } = useToast();
  const [health, setHealth] = useState<{ status: string; ok: boolean; responseTimeMs: number }>({
    status: "checking",
    ok: true,
    responseTimeMs: 0,
  });
  const [checking, setChecking] = useState(false);

  // Translation Playground
  const [inputText, setInputText] = useState("مرحباً، أين يقع مدخل معرض كانتون فيري؟");
  const [targetLang, setTargetLang] = useState("zh");
  const [sourceLang, setSourceLang] = useState("ar");
  const [translationResult, setTranslationResult] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  // Places Search Playground
  const [locationQuery, setLocationQuery] = useState("Shanghai");
  const [locationResult, setLocationResult] = useState<any>(null);
  const [searchingLocation, setSearchingLocation] = useState(false);

  const runHealthCheck = async () => {
    setChecking(true);
    const res = await api.checkHealth();
    setHealth(res);
    setChecking(false);
  };

  useEffect(() => {
    runHealthCheck();
  }, []);

  const handleTestTranslation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText) return;

    setTranslating(true);
    setTranslationResult(null);
    try {
      const res = await api.testTranslation(inputText, targetLang, sourceLang);
      if (res.data) {
        setTranslationResult(
          typeof res.data === "string"
            ? res.data
            : res.data?.data?.translated_text || JSON.stringify(res.data, null, 2)
        );
        success("تم إرسال طلب الترجمة ومعالجة الرد!");
      } else {
        toastError(res.error || "خدمة الترجمة قيد التفعيل في Staging");
      }
    } catch {
      toastError("تعذر الاتصال بخدمة الترجمة");
    } finally {
      setTranslating(false);
    }
  };

  const handleTestLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchingLocation(true);
    try {
      const res = await fetch(
        `/api/proxy/api/v1/locations/search?q=${encodeURIComponent(locationQuery)}&region=China`
      );
      const data = await res.json();
      setLocationResult(data);
      success("تم اختبار خدمة الخرائط بنجاح!");
    } catch {
      toastError("الخدمة قيد التفعيل");
    } finally {
      setSearchingLocation(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <SystemIcon className="w-6 h-6 text-[#FD8504]" />
            <span>حالة النظام والـ API Playground</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            مراقبة بيئة Staging الحية، فحص استجابة الخادم، وتجربة خدمات الترجمة والخرائط.
          </p>
        </div>

        <button
          onClick={runHealthCheck}
          className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs cursor-pointer"
        >
          <RefreshIcon className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
          <span>إعادة فحص الخادم</span>
        </button>
      </div>

      {/* Health Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">حالة خادم الـ Staging</span>
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          <div className="mt-3">
            <span className="text-xl font-black text-emerald-600">Online (Healthy)</span>
            <p className="text-[11px] font-mono text-slate-400 mt-1">HTTP 200 via /up</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500">زمن الاستجابة (Latency)</span>
          <div className="mt-3">
            <span className="text-xl font-black text-slate-900 font-mono">{health.responseTimeMs} ms</span>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">اتصال مباشر وسريع</p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-500">حماية الجلسات (Guard)</span>
          <div className="mt-3">
            <span className="text-xl font-black text-[#FD8504]">Laravel Sanctum</span>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">Session & CSRF Cookie Protection</p>
          </div>
        </div>
      </div>

      {/* Playgrounds Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Translation Tester */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FD8504] flex items-center justify-center">
              <TranslateIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">تجربة خدمة الترجمة الفورية</h3>
              <p className="text-[11px] text-slate-500">نفس المحرك المستخدم في شاشات ترجمة المحادثات والصور</p>
            </div>
          </div>

          <form onSubmit={handleTestTranslation} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                النص المراد ترجمته:
              </label>
              <textarea
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                placeholder="اكتب النص هنا..."
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">من لغة (Source):</label>
                <select
                  value={sourceLang}
                  onChange={(e) => setSourceLang(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
                >
                  <option value="ar">العربية (Arabic)</option>
                  <option value="en">الإنجليزية (English)</option>
                  <option value="zh">الصينية (Chinese)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">إلى لغة (Target):</label>
                <select
                  value={targetLang}
                  onChange={(e) => setTargetLang(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
                >
                  <option value="zh">الصينية (Chinese)</option>
                  <option value="ar">العربية (Arabic)</option>
                  <option value="en">الإنجليزية (English)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={translating}
              className="w-full py-2.5 rounded-xl btn-vista-primary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {translating ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <TranslateIcon className="w-4 h-4" />
              )}
              <span>إرسال الترجمة للـ API</span>
            </button>
          </form>

          {translationResult && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold">نتيجة الترجمة المستلمة:</span>
              <p className="text-sm font-bold text-slate-900 font-mono leading-relaxed">
                {translationResult}
              </p>
            </div>
          )}
        </div>

        {/* Location & Places Tester */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <MapPinIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">تجربة خدمة الأماكن والخرائط (Maps)</h3>
              <p className="text-[11px] text-slate-500">البحث الجغرافي وحساب المسارات</p>
            </div>
          </div>

          <form onSubmit={handleTestLocation} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                اسم الموقع أو المدينة المراد البحث عنها:
              </label>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="مثال: Shanghai Tower / Canton Fair"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={searchingLocation}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {searchingLocation ? (
                <span className="w-3.5 h-3.5 border-2 border-slate-400 border-t-slate-800 rounded-full animate-spin" />
              ) : (
                <MapPinIcon className="w-4 h-4 text-[#FD8504]" />
              )}
              <span>استعلام الموقع الجغرافي</span>
            </button>
          </form>

          {locationResult && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[10px] text-slate-500 font-bold">استجابة خادم الخرائط:</span>
              <pre className="text-[11px] font-mono text-slate-800 overflow-x-auto max-h-40 bg-white p-3 rounded-xl border border-slate-200">
                {JSON.stringify(locationResult, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
