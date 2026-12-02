"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { RefreshIcon, TranslateIcon, MapPinIcon } from "@/components/icons";
import { Button, Card, CardHeader, Field, Input, Notice, PageHeader, Select, Skeleton, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";

const LANGS = [
  { value: "ar", label: "العربية" },
  { value: "en", label: "الإنجليزية" },
  { value: "zh", label: "الصينية" },
];

interface Health {
  ok: boolean;
  responseTimeMs: number;
  checkedAt: Date;
}

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="ltr max-h-64 overflow-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] leading-relaxed text-zinc-700">
      {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
    </pre>
  );
}

export default function SystemPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [checking, setChecking] = useState(true);

  const [text, setText] = useState("مرحباً، أين يقع مدخل المعرض؟");
  const [source, setSource] = useState("ar");
  const [target, setTarget] = useState("zh");
  const [translating, setTranslating] = useState(false);
  const [translation, setTranslation] = useState<{ ok: boolean; status: number; body: unknown } | null>(null);

  const [query, setQuery] = useState("Shanghai");
  const [searching, setSearching] = useState(false);
  const [location, setLocation] = useState<{ ok: boolean; status: number; body: unknown } | null>(null);

  const runHealthCheck = useCallback(async () => {
    setChecking(true);
    const res = await api.checkHealth();
    setHealth({ ok: res.ok, responseTimeMs: res.responseTimeMs, checkedAt: new Date() });
    setChecking(false);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(runHealthCheck, 0);
    return () => window.clearTimeout(t);
  }, [runHealthCheck]);

  const translate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || source === target) return;
    setTranslating(true);
    const res = await api.testTranslation(text.trim(), target, source);
    const translated = res.data?.data?.text;
    setTranslation({ ok: !res.error, status: res.status, body: translated ?? res.data ?? res.error });
    setTranslating(false);
  };

  const searchLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/proxy/api/v1/locations/search?q=${encodeURIComponent(query.trim())}&region=China`, {
        headers: { Accept: "application/json" },
      });
      const body = await res.json().catch(() => null);
      setLocation({ ok: res.ok, status: res.status, body });
    } catch (err) {
      setLocation({ ok: false, status: 0, body: err instanceof Error ? err.message : "Network error" });
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <PageHeader
        title="حالة النظام"
        description="اتصال لوحة الإدارة بخادم Staging، وتجربة سريعة للخدمات."
        actions={
          <Button icon={<RefreshIcon className={checking ? "animate-spin" : ""} />} onClick={runHealthCheck} disabled={checking}>
            إعادة الفحص
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-[13px] text-zinc-500">الخادم</div>
          <div className="mt-2 flex items-center gap-2">
            {checking && !health ? (
              <Skeleton className="h-6 w-20" />
            ) : (
              <>
                <span className={cn("size-2.5 rounded-full", health?.ok ? "bg-emerald-500" : "bg-red-500")} />
                <span className="text-lg font-semibold text-zinc-900">{health?.ok ? "متصل" : "غير متاح"}</span>
              </>
            )}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[13px] text-zinc-500">زمن الاستجابة</div>
          <div className="mt-2 text-lg font-semibold tabular-nums text-zinc-900">
            {checking && !health ? <Skeleton className="h-6 w-16" /> : <span className="ltr">{health?.responseTimeMs} ms</span>}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-[13px] text-zinc-500">العنوان</div>
          <div className="ltr mt-2 truncate text-start font-mono text-sm text-zinc-900">api-staging.vistahub.bond</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <TranslateIcon className="size-4 text-zinc-400" />
                الترجمة
              </span>
            }
            description="DeepSeek · العربية والإنجليزية والصينية"
          />
          <form onSubmit={translate} className="space-y-4 p-5">
            <Notice tone="info">هذه الخدمة تتطلب توكن مستخدم من التطبيق، لذا قد ترجع 401 مع جلسة الإدارة.</Notice>
            <Field label="النص">
              <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="من">
                <Select value={source} onChange={(e) => setSource(e.target.value)}>
                  {LANGS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="إلى">
                <Select value={target} onChange={(e) => setTarget(e.target.value)}>
                  {LANGS.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {source === target && <p className="text-xs text-red-600">اختر لغتين مختلفتين.</p>}
            <Button type="submit" variant="primary" loading={translating} disabled={source === target || !text.trim()}>
              ترجمة
            </Button>
            {translation && (
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500">
                  النتيجة · <span className={cn("ltr font-mono", translation.ok ? "text-emerald-600" : "text-red-600")}>HTTP {translation.status}</span>
                </div>
                {translation.ok && typeof translation.body === "string" ? (
                  <p className="rounded-lg bg-zinc-50 px-3 py-2.5 text-sm text-zinc-900">{translation.body}</p>
                ) : (
                  <JsonBlock value={translation.body} />
                )}
              </div>
            )}
          </form>
        </Card>

        <Card>
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <MapPinIcon className="size-4 text-zinc-400" />
                البحث عن الأماكن
              </span>
            }
            description="Apple Maps · داخل الصين"
          />
          <form onSubmit={searchLocation} className="space-y-4 p-5">
            <Field label="اسم المكان أو المدينة">
              <Input dir="ltr" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Canton Fair" />
            </Field>
            <Button type="submit" variant="primary" loading={searching} disabled={!query.trim()}>
              بحث
            </Button>
            {location && (
              <div className="space-y-1.5">
                <div className="text-xs text-zinc-500">
                  النتيجة · <span className={cn("ltr font-mono", location.ok ? "text-emerald-600" : "text-red-600")}>HTTP {location.status}</span>
                </div>
                <JsonBlock value={location.body} />
              </div>
            )}
          </form>
        </Card>
      </div>
    </>
  );
}
