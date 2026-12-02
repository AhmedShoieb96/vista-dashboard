"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { Trip, Group, GroupMember, GroupJoinCredentials } from "@/types";
import {
  GroupsIcon,
  PlusIcon,
  TrashIcon,
  RefreshIcon,
  QrCodeIcon,
  UsersIcon,
  UserPlusIcon,
  EditIcon,
  CrownIcon,
  ScheduleIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";
import { useConfirm } from "@/contexts/ConfirmContext";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardGridSkeleton,
  DetailList,
  DetailRow,
  EmptyState,
  Field,
  IconButton,
  IdText,
  Input,
  Modal,
  Notice,
  PageHeader,
  Segmented,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { memberRole } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";

type MembersTab = "list" | "invite" | "transfer";

function GroupsContent() {
  const searchParams = useSearchParams();
  const urlTripId = searchParams.get("trip_id");

  const { success, error: toastError, info } = useToast();
  const { confirm } = useConfirm();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsLoaded, setTripsLoaded] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string>(urlTripId || "");
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  // Create / edit
  const [formOpen, setFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [form, setForm] = useState({ name: "", description: "", maxMembers: 20 });
  const [saving, setSaving] = useState(false);

  // Details
  const [detailGroup, setDetailGroup] = useState<Group | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Join credentials
  const [credsGroup, setCredsGroup] = useState<Group | null>(null);
  const [credentials, setCredentials] = useState<GroupJoinCredentials | null>(null);
  const [credsLoading, setCredsLoading] = useState(false);

  // Members
  const [membersGroup, setMembersGroup] = useState<Group | null>(null);
  const [membersTab, setMembersTab] = useState<MembersTab>("list");
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviteUserId, setInviteUserId] = useState("");
  const [inviting, setInviting] = useState(false);
  const [transferTarget, setTransferTarget] = useState("");
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    api.getTrips().then((data) => {
      setTrips(data || []);
      setTripsLoaded(true);
      setSelectedTripId((cur) => cur || data?.[0]?.public_id || "");
      if (!data?.length) setLoading(false);
    });
  }, []);

  const loadGroups = useCallback(
    async (tripId: string) => {
      if (!tripId) return;
      setLoading(true);
      try {
        setGroups((await api.getTripGroups(tripId)) || []);
      } catch {
        toastError("تعذر تحميل المجموعات");
      } finally {
        setLoading(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    if (!selectedTripId) return;
    const t = window.setTimeout(() => loadGroups(selectedTripId), 0);
    return () => window.clearTimeout(t);
  }, [selectedTripId, loadGroups]);

  // ---- Create / edit ----
  const openCreate = () => {
    setEditingGroup(null);
    setForm({ name: "", description: "", maxMembers: 20 });
    setFormOpen(true);
  };

  const openEdit = (g: Group) => {
    setEditingGroup(g);
    setForm({ name: g.name || "", description: g.description || "", maxMembers: g.max_members || 20 });
    setDetailGroup(null);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toastError("اكتب اسم المجموعة.");
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      max_members: Number(form.maxMembers),
    };
    const res = editingGroup
      ? await api.updateGroup(editingGroup.public_id, payload)
      : await api.createAdminGroup(selectedTripId, payload);
    setSaving(false);
    if (res.error) return toastError(res.error);
    success(editingGroup ? "تم حفظ التعديلات" : "تم إنشاء المجموعة");
    setFormOpen(false);
    loadGroups(selectedTripId);
  };

  // ---- Details ----
  const openDetails = async (g: Group) => {
    setDetailGroup(g);
    setDetailLoading(true);
    const fresh = await api.getGroup(g.public_id).catch(() => null);
    if (fresh) setDetailGroup(fresh);
    setDetailLoading(false);
  };

  // ---- Delete ----
  const handleDelete = async (g: Group) => {
    const ok = await confirm({
      title: "حذف المجموعة؟",
      description: `سيتم حذف "${g.name}" وكل بياناتها. لا يمكن التراجع عن هذا الإجراء.`,
      confirmLabel: "حذف",
      tone: "danger",
    });
    if (!ok) return;
    const res = await api.deleteGroup(g.public_id);
    if (res.status === 404) {
      toastError("الخادم لم يجد هذه المجموعة (404). تم تحديث القائمة.");
      loadGroups(selectedTripId);
    } else if (res.error) {
      toastError(res.error);
    } else {
      success("تم حذف المجموعة");
      setGroups((list) => list.filter((x) => x.public_id !== g.public_id));
    }
  };

  // ---- Join credentials ----
  const openCredentials = async (g: Group) => {
    setCredsGroup(g);
    setCredentials(null);
    setCredsLoading(true);
    setCredentials(await api.getGroupJoinCredentials(g.public_id));
    setCredsLoading(false);
  };

  const rotateCredentials = async () => {
    if (!credsGroup) return;
    const ok = await confirm({
      title: "إصدار رمز انضمام جديد؟",
      description: "سيتوقف الرمز الحالي ورابط الدعوة عن العمل فوراً.",
      confirmLabel: "إصدار رمز جديد",
    });
    if (!ok) return;
    setCredsLoading(true);
    const next = await api.rotateGroupJoinCredentials(credsGroup.public_id);
    setCredsLoading(false);
    if (!next) return toastError("تعذر إصدار رمز جديد");
    setCredentials(next);
    success("تم إصدار رمز انضمام جديد");
  };

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    info(`تم نسخ ${label}`);
  };

  // ---- Members ----
  const refreshMembers = async (groupId: string) => setMembers((await api.getGroupMembers(groupId)) || []);

  const openMembers = async (g: Group, tab: MembersTab = "list") => {
    setMembersGroup(g);
    setMembersTab(tab);
    setMembers([]);
    setMembersLoading(true);
    await refreshMembers(g.public_id);
    setMembersLoading(false);
  };

  const removeMember = async (m: GroupMember) => {
    if (!membersGroup) return;
    const ok = await confirm({
      title: "إزالة العضو؟",
      description: `سيتم إزالة ${m.user?.name || "هذا العضو"} من المجموعة.`,
      confirmLabel: "إزالة",
      tone: "danger",
    });
    if (!ok) return;
    const res = await api.removeGroupMember(membersGroup.public_id, m.public_id);
    if (res.error) return toastError(res.error);
    success("تمت إزالة العضو");
    refreshMembers(membersGroup.public_id);
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!membersGroup || !inviteUserId.trim()) return;
    setInviting(true);
    const res = await api.inviteUserToGroup(membersGroup.public_id, inviteUserId.trim());
    setInviting(false);
    if (res.error) return toastError(res.error);
    success("تم إرسال الدعوة");
    setInviteUserId("");
    setMembersTab("list");
    refreshMembers(membersGroup.public_id);
  };

  const transfer = async (targetId?: string) => {
    const target = (targetId || transferTarget).trim();
    if (!membersGroup || !target) return;
    const ok = await confirm({
      title: "نقل ملكية المجموعة؟",
      description: "سيحصل المالك الجديد على التحكم الكامل في المجموعة.",
      confirmLabel: "نقل الملكية",
    });
    if (!ok) return;
    setTransferring(true);
    const res = await api.transferGroupOwnership(membersGroup.public_id, target);
    setTransferring(false);
    if (res.error) return toastError(res.error);
    success("تم نقل الملكية");
    setTransferTarget("");
    setMembersTab("list");
    refreshMembers(membersGroup.public_id);
    loadGroups(selectedTripId);
  };

  const isOwner = (m: GroupMember) =>
    m.role === "owner" || (!!membersGroup?.owner_public_id && membersGroup.owner_public_id === m.user?.public_id);

  const noTrips = tripsLoaded && trips.length === 0;

  return (
    <>
      <PageHeader
        title="المجموعات"
        description="مجموعات كل رحلة وأعضاؤها ورموز الانضمام."
        actions={
          <Button variant="primary" icon={<PlusIcon />} onClick={openCreate} disabled={!selectedTripId}>
            مجموعة جديدة
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label htmlFor="trip" className="shrink-0 text-[13px] font-medium text-zinc-600">
          الرحلة
        </label>
        <Select
          id="trip"
          value={selectedTripId}
          onChange={(e) => setSelectedTripId(e.target.value)}
          disabled={!trips.length}
          className="sm:max-w-md"
        >
          {!trips.length && <option value="">لا توجد رحلات</option>}
          {trips.map((t) => (
            <option key={t.public_id} value={t.public_id}>
              {t.title}
            </option>
          ))}
        </Select>
        <IconButton label="تحديث" onClick={() => loadGroups(selectedTripId)} disabled={!selectedTripId}>
          <RefreshIcon className={loading ? "animate-spin" : ""} />
        </IconButton>
      </div>

      {noTrips ? (
        <Card>
          <EmptyState
            icon={<GroupsIcon />}
            title="لا توجد رحلات"
            description="المجموعات تتبع رحلة، فابدأ بإنشاء رحلة أولاً."
            action={
              <Link href="/trips" className="text-sm font-medium text-brand-700 hover:text-brand-800">
                الذهاب إلى الرحلات
              </Link>
            }
          />
        </Card>
      ) : loading ? (
        <CardGridSkeleton count={3} />
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<GroupsIcon />}
            title="لا توجد مجموعات لهذه الرحلة"
            description="أنشئ مجموعة تديرها الإدارة ثم ادعُ الأعضاء إليها."
            action={
              <Button variant="primary" size="sm" icon={<PlusIcon />} onClick={openCreate}>
                مجموعة جديدة
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <Card key={group.public_id} className="flex flex-col overflow-hidden transition-shadow duration-150 hover:shadow-sm">
              <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => openDetails(group)}
                    className="min-w-0 cursor-pointer text-start text-[15px] font-semibold leading-snug text-zinc-900 hover:text-brand-700"
                  >
                    {group.name}
                  </button>
                  <div className="-me-1.5 -mt-1 flex shrink-0 items-center">
                    <IconButton label="تعديل" size="sm" onClick={() => openEdit(group)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton label="حذف" size="sm" tone="danger" onClick={() => handleDelete(group)}>
                      <TrashIcon />
                    </IconButton>
                  </div>
                </div>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-[13px] leading-relaxed text-zinc-500">
                  {group.description || "بدون وصف"}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge>
                    {typeof group.members_count === "number"
                      ? `${group.members_count} من ${group.max_members} عضو`
                      : `حتى ${group.max_members} عضو`}
                  </Badge>
                  {group.owner_public_id && (
                    <Badge tone="brand">
                      <CrownIcon className="size-3" />
                      لها مالك
                    </Badge>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-zinc-100 border-t border-zinc-100 text-[13px]">
                <button
                  onClick={() => openMembers(group)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <UsersIcon className="size-4" />
                  الأعضاء
                </button>
                <button
                  onClick={() => openCredentials(group)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <QrCodeIcon className="size-4" />
                  الانضمام
                </button>
                <Link
                  href={`/schedules?trip_id=${selectedTripId}&group_id=${group.public_id}`}
                  className="inline-flex h-10 items-center justify-center gap-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
                >
                  <ScheduleIcon className="size-4" />
                  الجدول
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / edit */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingGroup ? "تعديل المجموعة" : "مجموعة جديدة"}
        description={editingGroup ? undefined : "ستكون المجموعة مملوكة للإدارة حتى تنقل ملكيتها."}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              إلغاء
            </Button>
            <Button variant="primary" type="submit" form="group-form" loading={saving}>
              {editingGroup ? "حفظ" : "إنشاء"}
            </Button>
          </>
        }
      >
        <form id="group-form" onSubmit={handleSave} className="space-y-4">
          <Field label="اسم المجموعة" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </Field>
          <Field label="الوصف">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="الحد الأقصى للأعضاء" required>
            <Input
              type="number"
              min={2}
              max={500}
              value={form.maxMembers}
              onChange={(e) => setForm({ ...form, maxMembers: Number(e.target.value) })}
              className="max-w-32"
            />
          </Field>
        </form>
      </Modal>

      {/* Details */}
      <Modal
        open={!!detailGroup}
        onClose={() => setDetailGroup(null)}
        title={detailGroup?.name}
        footer={
          detailGroup && (
            <Button variant="secondary" icon={<EditIcon />} onClick={() => openEdit(detailGroup)}>
              تعديل
            </Button>
          )
        }
      >
        {detailGroup &&
          (detailLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ) : (
            <>
              {detailGroup.description && <p className="mb-3 text-sm leading-relaxed text-zinc-600">{detailGroup.description}</p>}
              <DetailList>
                <DetailRow label="الحد الأقصى للأعضاء">{detailGroup.max_members}</DetailRow>
                {typeof detailGroup.members_count === "number" && (
                  <DetailRow label="عدد الأعضاء">{detailGroup.members_count}</DetailRow>
                )}
                <DetailRow label="المالك">
                  {detailGroup.owner?.name || (detailGroup.owner_public_id ? <IdText value={detailGroup.owner_public_id} /> : "الإدارة")}
                </DetailRow>
                {detailGroup.created_at && <DetailRow label="تاريخ الإنشاء">{formatDateTime(detailGroup.created_at)}</DetailRow>}
                <DetailRow label="معرف المجموعة">
                  <IdText value={detailGroup.public_id} full />
                </DetailRow>
              </DetailList>
            </>
          ))}
      </Modal>

      {/* Join credentials */}
      <Modal
        open={!!credsGroup}
        onClose={() => setCredsGroup(null)}
        size="sm"
        title="رمز الانضمام"
        description={credsGroup?.name}
        footer={
          <Button variant="secondary" icon={<RefreshIcon />} onClick={rotateCredentials} disabled={credsLoading}>
            إصدار رمز جديد
          </Button>
        }
      >
        {credsLoading ? (
          <div className="space-y-3">
            <Skeleton className="mx-auto h-12 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : !credentials ? (
          <p className="py-4 text-center text-sm text-zinc-500">لا يوجد رمز انضمام نشط لهذه المجموعة.</p>
        ) : (
          <div className="space-y-4">
            <button
              onClick={() => copy(credentials.join_code, "رمز الانضمام")}
              title="نسخ"
              className="w-full cursor-pointer rounded-lg border border-dashed border-zinc-300 bg-zinc-50 py-5 text-center transition-colors hover:bg-zinc-100"
            >
              <span className="ltr block font-mono text-3xl font-medium tracking-[0.3em] text-zinc-900">
                {credentials.join_code}
              </span>
              <span className="mt-1 block text-xs text-zinc-500">اضغط للنسخ</span>
            </button>
            {credentials.invite_url && (
              <Field label="رابط الدعوة">
                <div className="flex gap-2">
                  <Input readOnly dir="ltr" value={credentials.invite_url} className="font-mono text-xs" />
                  <Button variant="secondary" onClick={() => copy(credentials.invite_url!, "الرابط")}>
                    نسخ
                  </Button>
                </div>
              </Field>
            )}
            {(credentials.qr_payload || credentials.join_token) && (
              <Field label="بيانات رمز QR">
                <div className="flex gap-2">
                  <Input readOnly dir="ltr" value={credentials.qr_payload || credentials.join_token} className="font-mono text-xs" />
                  <Button
                    variant="secondary"
                    onClick={() => copy((credentials.qr_payload || credentials.join_token)!, "بيانات QR")}
                  >
                    نسخ
                  </Button>
                </div>
              </Field>
            )}
            {credentials.expires_at && (
              <p className="text-xs text-zinc-500">ينتهي في {formatDateTime(credentials.expires_at)}</p>
            )}
          </div>
        )}
      </Modal>

      {/* Members */}
      <Modal open={!!membersGroup} onClose={() => setMembersGroup(null)} title="أعضاء المجموعة" description={membersGroup?.name}>
        <Segmented<MembersTab>
          value={membersTab}
          onChange={setMembersTab}
          className="mb-4"
          options={[
            { value: "list", label: "الأعضاء", count: members.length },
            { value: "invite", label: "دعوة عضو" },
            { value: "transfer", label: "نقل الملكية" },
          ]}
        />

        {membersTab === "list" &&
          (membersLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-9 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-1/3" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : members.length === 0 ? (
            <EmptyState
              className="py-8"
              icon={<UsersIcon />}
              title="لا يوجد أعضاء بعد"
              action={
                <Button size="sm" icon={<UserPlusIcon />} onClick={() => setMembersTab("invite")}>
                  دعوة عضو
                </Button>
              }
            />
          ) : (
            <ul className="-mx-2 divide-y divide-zinc-100">
              {members.map((m) => {
                const owner = isOwner(m);
                const r = memberRole(owner ? "owner" : m.role);
                return (
                  <li key={m.public_id} className="flex items-center gap-3 px-2 py-2.5">
                    <Avatar name={m.user?.name} seed={m.user?.public_id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-zinc-900">{m.user?.name || "عضو"}</span>
                        <Badge tone={r.tone}>{r.label}</Badge>
                      </div>
                      <div className="ltr truncate text-start text-xs text-zinc-500">{m.user?.phone || m.user?.public_id}</div>
                    </div>
                    <div className="flex shrink-0 items-center">
                      {!owner && m.user?.public_id && (
                        <IconButton label="نقل الملكية لهذا العضو" size="sm" onClick={() => transfer(m.user.public_id)}>
                          <CrownIcon />
                        </IconButton>
                      )}
                      <IconButton label="إزالة من المجموعة" size="sm" tone="danger" onClick={() => removeMember(m)}>
                        <TrashIcon />
                      </IconButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}

        {membersTab === "invite" && (
          <form onSubmit={invite} className="space-y-4">
            <Field label="معرف المستخدم" hint="تجده في صفحة المستخدمين، ويصل للمستخدم دعوة داخل التطبيق.">
              <Input
                dir="ltr"
                className="font-mono"
                value={inviteUserId}
                onChange={(e) => setInviteUserId(e.target.value)}
                placeholder="01M37Q4JHQBK55TK6RXEBKVVCB"
                required
              />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" icon={<UserPlusIcon />} loading={inviting} disabled={!inviteUserId.trim()}>
                إرسال الدعوة
              </Button>
            </div>
          </form>
        )}

        {membersTab === "transfer" && (
          <div className="space-y-4">
            <Notice tone="warning">المالك الجديد يحصل على التحكم الكامل في المجموعة والمحادثة.</Notice>
            <Field label="معرف المالك الجديد">
              <Input
                dir="ltr"
                className="font-mono"
                value={transferTarget}
                onChange={(e) => setTransferTarget(e.target.value)}
                placeholder="معرف المستخدم أو المرشد"
              />
            </Field>
            {members.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[13px] font-medium text-zinc-700">أو اختر من الأعضاء</span>
                <div className="max-h-40 space-y-1 overflow-y-auto">
                  {members
                    .filter((m) => !isOwner(m))
                    .map((m) => {
                      const id = m.user?.public_id || m.public_id;
                      const selected = transferTarget === id;
                      return (
                        <button
                          key={m.public_id}
                          type="button"
                          onClick={() => setTransferTarget(id)}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-start text-sm transition-colors ${
                            selected ? "border-zinc-900 bg-zinc-50" : "border-zinc-200 hover:bg-zinc-50"
                          }`}
                        >
                          <Avatar name={m.user?.name} seed={id} size="sm" />
                          <span className="flex-1 truncate">{m.user?.name || "عضو"}</span>
                          <span className="ltr text-xs text-zinc-500">{m.user?.phone}</span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="primary" icon={<CrownIcon />} loading={transferring} disabled={!transferTarget.trim()} onClick={() => transfer()}>
                نقل الملكية
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function GroupsPage() {
  return (
    <Suspense fallback={<CardGridSkeleton count={3} />}>
      <GroupsContent />
    </Suspense>
  );
}
