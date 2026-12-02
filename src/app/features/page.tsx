"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { FeatureDefinition } from "@/types";
import { FeaturesIcon, EditIcon } from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Switch, TableSkeleton } from "@/components/ui";

export default function FeaturesPage() {
  const { success, error: toastError } = useToast();
  const [features, setFeatures] = useState<FeatureDefinition[]>([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<FeatureDefinition | null>(null);
  const [dailyLimit, setDailyLimit] = useState("5");
  const [unlimited, setUnlimited] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadFeatures = useCallback(async () => {
    setLoading(true);
    try {
      setFeatures((await api.getFeatures()) || []);
    } catch {
      toastError("تعذر تحميل الخدمات");
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    const t = window.setTimeout(loadFeatures, 0);
    return () => window.clearTimeout(t);
  }, [loadFeatures]);

  const openEdit = (f: FeatureDefinition) => {
    setEditing(f);
    setUnlimited(f.unlimited || f.default_daily_limit === null);
    setEnabled(f.enabled);
    setDailyLimit(f.default_daily_limit !== null ? String(f.default_daily_limit) : "5");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const limit = Number(dailyLimit);
    if (!unlimited && (!Number.isFinite(limit) || limit < 1)) return toastError("أدخل حداً يومياً صحيحاً.");
    setSaving(true);
    const res = await api.updateFeatureDefault(editing.key, { enabled, daily_limit: unlimited ? null : limit });
    setSaving(false);
    if (res.error) return toastError(res.error);
    success(`تم تحديث ${editing.name}`);
    setEditing(null);
    loadFeatures();
  };

  return (
    <>
      <PageHeader
        title="حدود الاستخدام"
        description="الحد اليومي الافتراضي لكل خدمة. يمكن تخصيصه لأي مستخدم من صفحة المستخدمين."
      />

      <Card>
        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : features.length === 0 ? (
          <EmptyState icon={<FeaturesIcon />} title="لا توجد خدمات مسجلة" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[680px]">
              <thead>
                <tr>
                  <th>الخدمة</th>
                  <th>الحد اليومي</th>
                  <th>الحالة</th>
                  <th>التطبيق</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {features.map((f) => (
                  <tr key={f.key}>
                    <td className="max-w-md">
                      <div className="font-medium text-zinc-900">{f.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500">
                        <span className="ltr font-mono">{f.key}</span>
                        {f.description && <span className="truncate">· {f.description}</span>}
                      </div>
                    </td>
                    <td className="tabular-nums text-zinc-700">
                      {f.unlimited || f.default_daily_limit === null ? (
                        <span className="text-zinc-500">غير محدود</span>
                      ) : (
                        `${f.default_daily_limit} / يوم`
                      )}
                    </td>
                    <td>
                      <Badge tone={f.enabled ? "success" : "neutral"} dot>
                        {f.enabled ? "مفعّلة" : "معطّلة"}
                      </Badge>
                    </td>
                    <td className="text-[13px] text-zinc-500" title={f.hard_enforceable ? "يُمنع الطلب عند تجاوز الحد" : "الحد للمتابعة فقط"}>
                      {f.hard_enforceable ? "إلزامي" : "مراقبة فقط"}
                    </td>
                    <td>
                      <Button size="sm" variant="ghost" icon={<EditIcon />} onClick={() => openEdit(f)}>
                        تعديل
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        size="sm"
        title={editing?.name}
        description={editing ? <span className="ltr font-mono text-xs">{editing.key}</span> : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit" form="feature-form" loading={saving}>
              حفظ
            </Button>
          </>
        }
      >
        <form id="feature-form" onSubmit={save} className="space-y-3">
          <Switch checked={enabled} onChange={setEnabled} label="الخدمة مفعّلة" description="عند التعطيل لن يتمكن أحد من استخدامها." />
          <Switch checked={unlimited} onChange={setUnlimited} label="بدون حد يومي" />
          {!unlimited && (
            <Field label="الحد اليومي لكل مستخدم" required>
              <Input type="number" min={1} max={100000} value={dailyLimit} onChange={(e) => setDailyLimit(e.target.value)} className="max-w-32" />
            </Field>
          )}
        </form>
      </Modal>
    </>
  );
}
