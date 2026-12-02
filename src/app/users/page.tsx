"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { User, UserFeatureLimit, UserFeatureUsage } from "@/types";
import { UsersIcon, SearchIcon, FeaturesIcon, EyeIcon, CheckIcon } from "@/components/icons";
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
  IconButton,
  IdText,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Segmented,
  Select,
  Skeleton,
  TableSkeleton,
  Toolbar,
} from "@/components/ui";
import { ROLE, role, userStatus, limitMode } from "@/lib/labels";
import { formatDateTime, formatNumber } from "@/lib/format";

type LimitMode = "inherit" | "unlimited" | "custom";

export default function UsersPage() {
  const { success, error: toastError } = useToast();
  const { prompt } = useConfirm();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [profileFilter, setProfileFilter] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState<number | undefined>();

  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [limitsUser, setLimitsUser] = useState<User | null>(null);
  const [limitsLoading, setLimitsLoading] = useState(false);
  const [limits, setLimits] = useState<UserFeatureLimit[]>([]);
  const [usage, setUsage] = useState<UserFeatureUsage[]>([]);
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getUsers({
        page,
        search: appliedSearch || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        profile_completed: profileFilter || undefined,
      });
      setUsers(res?.data || []);
      setLastPage(res?.meta?.last_page || 1);
      setTotal(res?.meta?.total);
    } catch {
      toastError("تعذر تحميل المستخدمين");
    } finally {
      setLoading(false);
    }
  }, [page, appliedSearch, roleFilter, statusFilter, profileFilter, toastError]);

  useEffect(() => {
    const t = window.setTimeout(loadUsers, 0);
    return () => window.clearTimeout(t);
  }, [loadUsers]);

  const filterChange = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    setter(e.target.value);
    setPage(1);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  const hasFilters = !!(appliedSearch || roleFilter || statusFilter || profileFilter);
  const clearFilters = () => {
    setSearch("");
    setAppliedSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setProfileFilter("");
    setPage(1);
  };

  const openDetails = async (u: User) => {
    setDetailUser(u);
    setDetailLoading(true);
    const full = await api.getUser(u.public_id).catch(() => null);
    if (full) setDetailUser(full);
    setDetailLoading(false);
  };

  const openLimits = async (u: User) => {
    setDetailUser(null);
    setLimitsUser(u);
    setLimits([]);
    setUsage([]);
    setLimitsLoading(true);
    try {
      const [l, us] = await Promise.all([api.getUserFeatureLimits(u.public_id), api.getUserFeatureUsage(u.public_id)]);
      setLimits(Array.isArray(l) ? l : []);
      setUsage(Array.isArray(us) ? us : []);
    } catch {
      toastError("تعذر تحميل حدود المستخدم");
    } finally {
      setLimitsLoading(false);
    }
  };

  const changeLimit = async (fl: UserFeatureLimit, mode: LimitMode) => {
    if (!limitsUser) return;
    let dailyLimit: number | undefined;
    if (mode === "custom") {
      const val = await prompt({
        title: "حد يومي مخصص",
        description: fl.key,
        label: "عدد الطلبات المسموح بها يومياً",
        inputType: "number",
        min: 0,
        defaultValue: String(fl.daily_limit ?? 10),
        confirmLabel: "حفظ",
      });
      if (val === null) return;
      dailyLimit = Number(val);
      if (!Number.isFinite(dailyLimit) || dailyLimit < 0) return toastError("أدخل رقماً صحيحاً.");
    } else if (mode === fl.mode) {
      return;
    }
    setUpdatingKey(fl.key);
    const res = await api.setUserFeatureLimit(limitsUser.public_id, fl.key, { mode, daily_limit: dailyLimit });
    if (res.error) {
      setUpdatingKey(null);
      return toastError(res.error);
    }
    setLimits(await api.getUserFeatureLimits(limitsUser.public_id));
    setUpdatingKey(null);
    success("تم تحديث الحد");
  };

  return (
    <>
      <PageHeader title="المستخدمون" description="حسابات المسافرين وأدوارهم وحدود استخدامهم." />

      <Card>
        <Toolbar className="lg:flex-row">
          <form onSubmit={submitSearch} className="relative w-full lg:max-w-xs">
            <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم أو رقم الهاتف" className="ps-9" />
          </form>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Select value={roleFilter} onChange={filterChange(setRoleFilter)} className="sm:w-36" aria-label="الدور">
              <option value="">كل الأدوار</option>
              {["regular_user", "tour_guide", "super_admin"].map((k) => (
                <option key={k} value={k}>
                  {ROLE[k].label}
                </option>
              ))}
            </Select>
            <Select value={statusFilter} onChange={filterChange(setStatusFilter)} className="sm:w-32" aria-label="الحالة">
              <option value="">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="suspended">موقوف</option>
            </Select>
            <Select value={profileFilter} onChange={filterChange(setProfileFilter)} className="sm:w-36" aria-label="الملف الشخصي">
              <option value="">كل الملفات</option>
              <option value="1">ملف مكتمل</option>
              <option value="0">ملف غير مكتمل</option>
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                مسح
              </Button>
            )}
          </div>
        </Toolbar>

        {loading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={<UsersIcon />}
            title={hasFilters ? "لا توجد نتائج" : "لا يوجد مستخدمون بعد"}
            description={hasFilters ? "جرّب بحثاً أو فلاتر مختلفة." : undefined}
            action={
              hasFilters ? (
                <Button size="sm" onClick={clearFilters}>
                  مسح الفلاتر
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>الهاتف</th>
                  <th>الدور</th>
                  <th>الملف</th>
                  <th>الحالة</th>
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const st = userStatus(u.status);
                  return (
                    <tr key={u.public_id}>
                      <td>
                        <button onClick={() => openDetails(u)} className="flex cursor-pointer items-center gap-3 text-start">
                          <Avatar name={u.name} seed={u.public_id} />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-zinc-900 hover:text-brand-700">{u.name || "بدون اسم"}</div>
                            <div className="truncate text-xs text-zinc-500">{u.email || "—"}</div>
                          </div>
                        </button>
                      </td>
                      <td>
                        <span className="ltr inline-flex items-center gap-1.5 text-[13px] tabular-nums text-zinc-700">
                          {u.phone}
                          {u.phone_verified_at && (
                            <span title="رقم موثق" className="text-emerald-600">
                              <CheckIcon className="size-3.5" />
                            </span>
                          )}
                        </span>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {(u.roles?.length ? u.roles : ["regular_user"]).map((r) => (
                            <Badge key={r} tone={role(r).tone}>
                              {role(r).label}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="text-[13px] text-zinc-600">{u.profile_completed ? "مكتمل" : <span className="text-zinc-400">غير مكتمل</span>}</td>
                      <td>
                        <Badge tone={st.tone} dot>
                          {st.label}
                        </Badge>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-0.5">
                          <IconButton label="عرض الملف" onClick={() => openDetails(u)}>
                            <EyeIcon />
                          </IconButton>
                          <IconButton label="حدود الاستخدام" onClick={() => openLimits(u)}>
                            <FeaturesIcon />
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

      {/* User details */}
      <Modal
        open={!!detailUser}
        onClose={() => setDetailUser(null)}
        title="ملف المستخدم"
        footer={
          detailUser && (
            <Button icon={<FeaturesIcon />} onClick={() => openLimits(detailUser)}>
              حدود الاستخدام
            </Button>
          )
        }
      >
        {detailUser && (
          <>
            <div className="mb-4 flex items-center gap-3">
              <Avatar name={detailUser.name} seed={detailUser.public_id} size="lg" />
              <div className="min-w-0">
                <div className="truncate text-base font-semibold text-zinc-900">{detailUser.name || "بدون اسم"}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge tone={userStatus(detailUser.status).tone} dot>
                    {userStatus(detailUser.status).label}
                  </Badge>
                  {(detailUser.roles || []).map((r) => (
                    <Badge key={r} tone={role(r).tone}>
                      {role(r).label}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            {detailLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ) : (
              <DetailList>
                <DetailRow label="الهاتف">
                  <span className="ltr tabular-nums">{detailUser.phone}</span>
                  <span className="ms-2 text-xs font-normal text-zinc-500">{detailUser.phone_verified_at ? "موثق" : "غير موثق"}</span>
                </DetailRow>
                <DetailRow label="البريد الإلكتروني">
                  {detailUser.email ? <span className="ltr">{detailUser.email}</span> : <span className="text-zinc-400">—</span>}
                </DetailRow>
                <DetailRow label="اللغة">{(detailUser.preferred_locale || "ar").toUpperCase()}</DetailRow>
                <DetailRow label="الملف الشخصي">{detailUser.profile_completed ? "مكتمل" : "غير مكتمل"}</DetailRow>
                <DetailRow label="آخر دخول">{detailUser.last_login_at ? formatDateTime(detailUser.last_login_at) : "—"}</DetailRow>
                {detailUser.tour_guide && (
                  <DetailRow label="حالة المرشد">{String(detailUser.tour_guide.status ?? "—")}</DetailRow>
                )}
                <DetailRow label="المعرف">
                  <IdText value={detailUser.public_id} full />
                </DetailRow>
              </DetailList>
            )}
          </>
        )}
      </Modal>

      {/* Feature limits */}
      <Modal
        open={!!limitsUser}
        onClose={() => setLimitsUser(null)}
        size="lg"
        title="حدود الاستخدام"
        description={limitsUser ? `${limitsUser.name || limitsUser.phone} · الاستهلاك محسوب لليوم الحالي (UTC)` : undefined}
      >
        {limitsLoading ? (
          <div className="space-y-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-7 w-60" />
              </div>
            ))}
          </div>
        ) : limits.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-500">لا توجد خدمات مسجلة.</p>
        ) : (
          <ul className="-mx-1 divide-y divide-zinc-100">
            {limits.map((fl) => {
              const u = usage.find((x) => x.key === fl.key);
              const mode = (["inherit", "unlimited", "custom"].includes(fl.mode) ? fl.mode : "inherit") as LimitMode;
              const busy = updatingKey === fl.key;
              return (
                <li key={fl.key} className="flex flex-col gap-3 px-1 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="ltr font-mono text-[13px] font-medium text-zinc-900">{fl.key}</span>
                      {mode === "custom" && fl.daily_limit !== null && (
                        <Badge tone={limitMode(mode).tone}>{fl.daily_limit} / يوم</Badge>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500">
                      {u
                        ? `استُخدم ${formatNumber(u.current_day_usage)} اليوم${
                            u.remaining_quota !== null && u.remaining_quota !== undefined ? ` · متبقي ${formatNumber(u.remaining_quota)}` : ""
                          }`
                        : "لا يوجد استهلاك اليوم"}
                    </div>
                  </div>
                  <div className={busy ? "pointer-events-none opacity-60" : ""}>
                    <Segmented<LimitMode>
                      value={mode}
                      onChange={(m) => changeLimit(fl, m)}
                      options={[
                        { value: "inherit", label: "الافتراضي" },
                        { value: "unlimited", label: "غير محدود" },
                        { value: "custom", label: "مخصص" },
                      ]}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </>
  );
}
