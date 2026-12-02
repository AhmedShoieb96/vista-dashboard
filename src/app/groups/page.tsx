"use client";

import React, { useEffect, useState } from "react";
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
  CopyIcon,
  XIcon,
  EditIcon,
  EyeIcon,
  CrownIcon,
  UserCheckIcon,
  KeyIcon,
  ShieldIcon,
  CheckIcon,
  ScheduleIcon,
} from "@/components/icons";
import { useToast } from "@/contexts/ToastContext";

export default function GroupsPage() {
  const searchParams = useSearchParams();
  const urlTripId = searchParams.get("trip_id");

  const { success, error: toastError, info } = useToast();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>(urlTripId || "");
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(false);

  // Group Create Modal (POST /trips/{trip_id}/groups)
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDesc, setGroupDesc] = useState("");
  const [maxMembers, setMaxMembers] = useState(20);
  const [creating, setCreating] = useState(false);

  // Group Edit Modal (PATCH /groups/{group_id})
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editMaxMembers, setEditMaxMembers] = useState(20);
  const [updating, setUpdating] = useState(false);

  // Group Show / Details Modal (GET /groups/{group_id})
  const [showModalOpen, setShowModalOpen] = useState(false);
  const [detailGroup, setDetailGroup] = useState<Group | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Credentials Modal (GET & POST rotate)
  const [credsModalOpen, setCredsModalOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [credentials, setCredentials] = useState<GroupJoinCredentials | null>(null);
  const [credsLoading, setCredsLoading] = useState(false);

  // Members Modal (List, Remove, Invite, Transfer Ownership)
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [membersTab, setMembersTab] = useState<"list" | "invite" | "transfer">("list");
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [inviteUserId, setInviteUserId] = useState("");
  const [transferTargetUserId, setTransferTargetUserId] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [inviting, setInviting] = useState(false);

  // Load Trips
  useEffect(() => {
    api.getTrips().then((data) => {
      setTrips(data || []);
      if (!selectedTripId && data && data.length > 0) {
        setSelectedTripId(data[0].public_id);
      }
    });
  }, [selectedTripId]);

  // Load Groups for selected Trip
  const loadGroups = async (tripId: string) => {
    if (!tripId) return;
    setLoading(true);
    try {
      const data = await api.getTripGroups(tripId);
      setGroups(data || []);
    } catch {
      toastError("تعذر تحميل المجموعات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      loadGroups(selectedTripId);
    }
  }, [selectedTripId]);

  // 1. Create Admin-Owned Group (POST /trips/{trip_id}/groups)
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripId) {
      toastError("يرجى اختيار رحلة أولاً");
      return;
    }
    if (!groupName.trim()) {
      toastError("يرجى كتابة اسم المجموعة");
      return;
    }

    setCreating(true);
    const res = await api.createAdminGroup(selectedTripId, {
      name: groupName.trim(),
      description: groupDesc.trim(),
      max_members: Number(maxMembers),
    });
    setCreating(false);

    if (res.error) {
      toastError(res.error);
    } else {
      success("تم إنشاء المجموعة بنجاح!");
      setCreateModalOpen(false);
      setGroupName("");
      setGroupDesc("");
      setMaxMembers(20);
      loadGroups(selectedTripId);
    }
  };

  // 2. Open Edit Modal
  const openEditModal = (g: Group) => {
    setEditingGroup(g);
    setEditName(g.name || "");
    setEditDesc(g.description || "");
    setEditMaxMembers(g.max_members || 20);
    setEditModalOpen(true);
  };

  // 3. Submit Update Group (PATCH /groups/{group_id})
  const handleUpdateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;
    if (!editName.trim()) {
      toastError("يرجى كتابة اسم المجموعة");
      return;
    }

    setUpdating(true);
    const res = await api.updateGroup(editingGroup.public_id, {
      name: editName.trim(),
      description: editDesc.trim(),
      max_members: Number(editMaxMembers),
    });
    setUpdating(false);

    if (res.error) {
      toastError(res.error);
    } else {
      success("تم تحديث بيانات المجموعة بنجاح!");
      setEditModalOpen(false);
      if (selectedTripId) loadGroups(selectedTripId);
    }
  };

  // 4. Show Group Details (GET /groups/{group_id})
  const openShowModal = async (g: Group) => {
    setDetailGroup(g);
    setShowModalOpen(true);
    setDetailLoading(true);
    try {
      const fresh = await api.getGroup(g.public_id);
      if (fresh) {
        setDetailGroup(fresh);
      }
    } catch {
      // keep initial group
    } finally {
      setDetailLoading(false);
    }
  };

  // 5. Delete Group (DELETE /groups/{group_id})
  const handleDeleteGroup = async (groupId: string, name: string) => {
    if (!confirm(`هل أنت متأكد من حذف مجموعة "${name}"؟`)) return;
    const res = await api.deleteGroup(groupId);
    if (res.status === 404) {
      // Backend could not resolve this group for deletion (already deleted or not bound by public_id).
      toastError(`تعذر حذف المجموعة: السيرفر لم يجد المجموعة (404). ID: ${groupId}`);
      loadGroups(selectedTripId);
    } else if (res.error) {
      toastError(res.error);
    } else {
      success("تم حذف المجموعة بنجاح");
      loadGroups(selectedTripId);
    }
  };

  // 6. Join Credentials (GET /groups/{group_id}/join-credentials)
  const handleOpenCredentials = async (g: Group) => {
    setSelectedGroup(g);
    setCredsModalOpen(true);
    setCredsLoading(true);
    const creds = await api.getGroupJoinCredentials(g.public_id);
    setCredentials(creds);
    setCredsLoading(false);
  };

  // 7. Rotate Join Credentials (POST /groups/{group_id}/join-credentials/rotate)
  const handleRotateCredentials = async () => {
    if (!selectedGroup) return;
    if (!confirm("هل أنت متأكد من تدوير كود الانضمام؟ سيتم إبطال الكود الحالي فوراً.")) return;
    setCredsLoading(true);
    const newCreds = await api.rotateGroupJoinCredentials(selectedGroup.public_id);
    setCredentials(newCreds);
    setCredsLoading(false);
    success("تم تدوير رمز الانضمام والـ QR بنجاح!");
  };

  // 8. Open Members Modal (GET /groups/{group_id}/members)
  const handleOpenMembers = async (g: Group, defaultTab: "list" | "invite" | "transfer" = "list") => {
    setSelectedGroup(g);
    setMembersTab(defaultTab);
    setMembersModalOpen(true);
    setMembersLoading(true);
    const m = await api.getGroupMembers(g.public_id);
    setMembers(m || []);
    setMembersLoading(false);
  };

  // 9. Remove Member (DELETE /groups/{group_id}/members/{member_public_id})
  const handleRemoveMember = async (memberPublicId: string) => {
    if (!selectedGroup) return;
    if (!confirm("هل أنت متأكد من إزالة هذا العضو من المجموعة؟")) return;

    const res = await api.removeGroupMember(selectedGroup.public_id, memberPublicId);
    if (res.error) {
      toastError(res.error);
    } else {
      success("تمت إزالة العضو بنجاح");
      const updated = await api.getGroupMembers(selectedGroup.public_id);
      setMembers(updated || []);
      if (selectedTripId) loadGroups(selectedTripId);
    }
  };

  // 10. Direct Invitation (POST /groups/{group_id}/invitations)
  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !inviteUserId.trim()) {
      toastError("يرجى إدخال المعرف العام للمستخدم المراد دعوته");
      return;
    }

    setInviting(true);
    const res = await api.inviteUserToGroup(selectedGroup.public_id, inviteUserId.trim());
    setInviting(false);

    if (res.error) {
      toastError(res.error);
    } else {
      success("تم إرسال الدعوة إلى المستخدم بنجاح!");
      setInviteUserId("");
      setMembersTab("list");
      const updated = await api.getGroupMembers(selectedGroup.public_id);
      setMembers(updated || []);
    }
  };

  // 11. Transfer Group Ownership (POST /groups/{group_id}/transfer-ownership)
  const handleTransferOwnership = async (overrideUserId?: string) => {
    const targetUserId = overrideUserId || transferTargetUserId.trim();
    if (!selectedGroup || !targetUserId) {
      toastError("يرجى تحديد أو إدخال المعرف العام للمالك الجديد (Guide/User Public ID)");
      return;
    }

    if (!confirm(`هل أنت متأكد من نقل ملكية مجموعة "${selectedGroup.name}" إلى المستخدم المعرف بـ (${targetUserId})؟`)) {
      return;
    }

    setTransferring(true);
    const res = await api.transferGroupOwnership(selectedGroup.public_id, targetUserId);
    setTransferring(false);

    if (res.error) {
      toastError(res.error);
    } else {
      success("تم نقل ملكية المجموعة بنجاح إلى المالك الجديد!");
      setTransferTargetUserId("");
      setMembersTab("list");
      const updated = await api.getGroupMembers(selectedGroup.public_id);
      setMembers(updated || []);
      if (selectedTripId) loadGroups(selectedTripId);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    info(`تم نسخ ${label} إلى الحافظة`);
  };

  const currentTrip = trips.find((t) => t.public_id === selectedTripId);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2">
            <GroupsIcon className="w-6 h-6 text-[#FD8504]" />
            <span>إدارة المجموعات (Admin Groups)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            إدارة مجموعات الرحلات، قوائم الأعضاء، الدعوات المباشرة، نقل الملكية، وتدوير أكواد الانضمام.
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          disabled={!selectedTripId}
          className="btn-vista-primary px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <PlusIcon className="w-4 h-4" />
          <span>إنشاء مجموعة جديدة (Admin-Owned)</span>
        </button>
      </div>

      {/* Select Trip & Refresh Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <span className="text-xs font-bold text-slate-700 shrink-0">اختر الرحلة السياحية:</span>
          <select
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="w-full md:w-80 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-semibold focus:outline-none focus:border-[#FD8504] focus:bg-white"
          >
            {trips.length === 0 && <option value="">لا توجد رحلات مضافة</option>}
            {trips.map((t) => (
              <option key={t.public_id} value={t.public_id}>
                {t.title} ({t.country})
              </option>
            ))}
          </select>
          {currentTrip && (
            <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[#FD8504] text-[11px] font-bold">
              Trip ID: {currentTrip.public_id.slice(0, 10)}...
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={() => loadGroups(selectedTripId)}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition cursor-pointer"
            title="تحديث المجموعات"
          >
            <RefreshIcon className={`w-4 h-4 ${loading ? "animate-spin text-[#FD8504]" : ""}`} />
          </button>
        </div>
      </div>

      {/* Groups List Grid */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
          <span className="w-8 h-8 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-semibold">جاري تحميل المجموعات من الخادم...</span>
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FD8504] mx-auto flex items-center justify-center">
            <GroupsIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800">لا توجد مجموعات تابعة لهذه الرحلة</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            لم يتم إنشاء مجموعات لهذه الرحلة بعد. يمكنك إنشاء مجموعة مملوكة للإدارة (Admin-Owned Group) الآن.
          </p>
          <button
            onClick={() => setCreateModalOpen(true)}
            disabled={!selectedTripId}
            className="btn-vista-primary px-4 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-2 disabled:opacity-50 shadow-sm cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>إنشاء أول مجموعة</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {groups.map((group) => (
            <div
              key={group.public_id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between hover:border-[#FD8504]/50 shadow-xs transition group"
            >
              <div>
                {/* Header tags & Action buttons */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700">
                      الحد الأقصى: {group.max_members} عضو
                    </span>
                    {group.owner_public_id && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 flex items-center gap-1">
                        <CrownIcon className="w-3 h-3 text-amber-600" />
                        <span>مخصصة لمالك</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <Link
                      href={`/schedules?group_id=${group.public_id}&trip_id=${selectedTripId}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#FD8504] hover:bg-orange-50 transition cursor-pointer"
                      title="جدول الأنشطة والمزارات (Group Schedule)"
                    >
                      <ScheduleIcon className="w-4 h-4" />
                    </Link>

                    <button
                      onClick={() => openShowModal(group)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                      title="عرض التفاصيل (Show Group)"
                    >
                      <EyeIcon className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => openEditModal(group)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#FD8504] hover:bg-orange-50 transition cursor-pointer"
                      title="تعديل المجموعة (Update Group)"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteGroup(group.public_id, group.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="حذف المجموعة (Delete Group)"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#FD8504] transition">
                  {group.name}
                </h3>
                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed min-h-[36px]">
                  {group.description || "لا يوجد وصف محدد للمجموعة."}
                </p>

                <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                  <span>Group ID: {group.public_id.slice(0, 14)}...</span>
                </div>
              </div>

              {/* Action Buttons: Members & Join Credentials */}
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenMembers(group, "list")}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <UsersIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                  <span>الأعضاء والدعوات</span>
                </button>

                <button
                  onClick={() => handleOpenCredentials(group)}
                  className="flex-1 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-[#FD8504] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <QrCodeIcon className="w-3.5 h-3.5" />
                  <span>كود الانضمام</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1. Create Group Modal (POST /trips/{trip_id}/groups) */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <GroupsIcon className="w-5 h-5 text-[#FD8504]" />
                <span>إنشاء مجموعة جديدة (Admin-Owned)</span>
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  اسم المجموعة (Name) *
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="مثال: Postman Admin Group"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الوصف (Description)
                </label>
                <textarea
                  rows={2}
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="مثال: Admin-owned manual test group"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الحد الأقصى للأعضاء (Max Members) *
                </label>
                <input
                  type="number"
                  min="2"
                  max="500"
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-xs bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="btn-vista-primary px-5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  {creating && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  <span>إنشاء المجموعة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Edit Group Modal (PATCH /groups/{group_id}) */}
      {editModalOpen && editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <EditIcon className="w-5 h-5 text-[#FD8504]" />
                <span>تعديل بيانات المجموعة (Update Group)</span>
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  اسم المجموعة (Name) *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="اسم المجموعة..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الوصف (Description)
                </label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="وصف المجموعة..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  الحد الأقصى للأعضاء (Max Members) *
                </label>
                <input
                  type="number"
                  min="2"
                  max="500"
                  value={editMaxMembers}
                  onChange={(e) => setEditMaxMembers(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#FD8504] focus:bg-white"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl font-semibold text-xs bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="btn-vista-primary px-5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  {updating && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  <span>حفظ التعديلات</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Show Group Modal (GET /groups/{group_id}) */}
      {showModalOpen && detailGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <EyeIcon className="w-5 h-5 text-[#FD8504]" />
                <span>تفاصيل المجموعة (Show Group)</span>
              </h3>
              <button
                onClick={() => setShowModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب تفاصيل المجموعة...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block">اسم المجموعة:</span>
                    <span className="text-sm font-extrabold text-slate-900">{detailGroup.name}</span>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-slate-500 block">الوصف:</span>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {detailGroup.description || "لا يوجد وصف"}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block">الحد الأقصى للأعضاء:</span>
                      <span className="text-xs font-extrabold text-slate-800">{detailGroup.max_members}</span>
                    </div>

                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block">معرف الرحلة (Trip ID):</span>
                      <span className="text-[11px] font-mono text-slate-700 truncate block">
                        {detailGroup.trip_public_id || detailGroup.trip_id || selectedTripId}
                      </span>
                    </div>
                  </div>

                  {detailGroup.owner_public_id && (
                    <div className="pt-2 border-t border-slate-200/60">
                      <span className="text-[11px] font-bold text-slate-500 block">المالك الحالي (Owner ID):</span>
                      <span className="text-[11px] font-mono text-slate-800">{detailGroup.owner_public_id}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500 block">المعرف العام (Public ID):</span>
                      <span className="text-[11px] font-mono text-slate-800">{detailGroup.public_id}</span>
                    </div>
                    <button
                      onClick={() => copyToClipboard(detailGroup.public_id, "معرف المجموعة")}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200"
                      title="نسخ المعرف"
                    >
                      <CopyIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    onClick={() => {
                      setShowModalOpen(false);
                      openEditModal(detailGroup);
                    }}
                    className="btn-vista-primary px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <EditIcon className="w-3.5 h-3.5" />
                    <span>تعديل المجموعة</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Join Credentials & QR Code Modal (GET & POST /rotate) */}
      {credsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <QrCodeIcon className="w-5 h-5 text-[#FD8504]" />
                <span>بيانات الانضمام للمجموعة (Credentials)</span>
              </h3>
              <button
                onClick={() => setCredsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {credsLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                <span className="w-6 h-6 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-semibold">جاري جلب بيانات الانضمام...</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-xs text-slate-600 font-bold">كود الانضمام المباشر (Group Code):</span>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-300">
                    <span className="font-mono font-black text-2xl text-[#FD8504] tracking-widest">
                      {credentials?.join_code || "لا يوجد كود نشط"}
                    </span>
                    {credentials?.join_code && (
                      <button
                        onClick={() => copyToClipboard(credentials.join_code, "كود الانضمام")}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        title="نسخ الكود"
                      >
                        <CopyIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {credentials?.invite_url && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-xs text-slate-600 font-bold">رابط الدعوة المباشر (Invite URL):</span>
                    <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-300">
                      <span className="font-mono text-xs text-slate-800 truncate max-w-[240px]">
                        {credentials.invite_url}
                      </span>
                      <button
                        onClick={() => copyToClipboard(credentials.invite_url!, "رابط الدعوة")}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        title="نسخ الرابط"
                      >
                        <CopyIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-xs text-slate-600 font-bold">بيانات الـ QR / التوكن (QR Payload):</span>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-slate-300">
                    <span className="font-mono text-xs text-slate-800 truncate max-w-[240px]">
                      {credentials?.qr_payload || credentials?.join_token || "غير متاح"}
                    </span>
                    {(credentials?.qr_payload || credentials?.join_token) && (
                      <button
                        onClick={() => copyToClipboard(credentials.qr_payload || credentials.join_token!, "بيانات الـ QR")}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                        title="نسخ التوكن"
                      >
                        <CopyIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {credentials?.expires_at && (
                  <div className="text-[11px] text-slate-500 bg-slate-100 p-2.5 rounded-xl border border-slate-200">
                    ينتهي الكود في: <span className="font-semibold text-slate-700">{credentials.expires_at}</span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    onClick={handleRotateCredentials}
                    className="w-full py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <RefreshIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                    <span>تدوير كود الانضمام (Rotate Join Credentials)</span>
                  </button>
                  <p className="text-[10px] text-slate-500 text-center mt-2">
                    تدوير الكود يؤدي لإلغاء صلاحية الكود القديم وإصدار كود جديد فورياً للأمان.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Members, Direct Invitation & Transfer Ownership Modal */}
      {membersModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UsersIcon className="w-5 h-5 text-[#FD8504]" />
                <span>إدارة أعضاء المجموعة: {selectedGroup?.name}</span>
              </h3>
              <button
                onClick={() => setMembersModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs Navigation */}
            <div className="flex items-center gap-2 mb-4 p-1 bg-slate-100 rounded-2xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMembersTab("list")}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  membersTab === "list"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UsersIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                <span>الأعضاء ({members.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setMembersTab("invite")}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  membersTab === "invite"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserPlusIcon className="w-3.5 h-3.5 text-[#FD8504]" />
                <span>دعوة مباشرة (Direct Invite)</span>
              </button>

              <button
                type="button"
                onClick={() => setMembersTab("transfer")}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  membersTab === "transfer"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <CrownIcon className="w-3.5 h-3.5 text-amber-500" />
                <span>نقل الملكية (Ownership)</span>
              </button>
            </div>

            {/* Tab 1: Members List */}
            {membersTab === "list" && (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {membersLoading ? (
                  <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                    <span className="w-5 h-5 border-2 border-[#FD8504] border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-semibold">جاري تحميل قائمة الأعضاء...</span>
                  </div>
                ) : members.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                    لا يوجد أعضاء منضمين في هذه المجموعة حتى الآن.
                    <br />
                    <button
                      onClick={() => setMembersTab("invite")}
                      className="mt-3 text-[#FD8504] font-bold underline cursor-pointer"
                    >
                      إرسال دعوة لمستخدم الآن
                    </button>
                  </div>
                ) : (
                  members.map((m) => {
                    const isOwner = m.role === "owner" || (selectedGroup?.owner_public_id && selectedGroup.owner_public_id === m.user?.public_id);
                    return (
                      <div
                        key={m.public_id}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:border-slate-300 transition"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              {m.user?.name || "مستخدم Vista Hub"}
                            </span>
                            {isOwner ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                                <CrownIcon className="w-3 h-3 text-amber-600" />
                                <span>المالك (Owner)</span>
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">
                                {m.role}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                            {m.user?.phone || m.user?.public_id || m.public_id}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {/* Transfer Ownership Shortcut */}
                          {!isOwner && m.user?.public_id && (
                            <button
                              onClick={() => handleTransferOwnership(m.user.public_id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                              title="نقل ملكية المجموعة إلى هذا العضو"
                            >
                              <CrownIcon className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Remove Member */}
                          <button
                            onClick={() => handleRemoveMember(m.public_id)}
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                            title="إزالة العضو من المجموعة"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: Direct Invitation (POST /groups/{id}/invitations) */}
            {membersTab === "invite" && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-200 text-xs text-slate-700 leading-relaxed">
                  <span className="font-bold text-[#FD8504] block mb-1">دعوة مباشرة لمستخدم (Create Direct Invitation):</span>
                  تتيح لك إرسال دعوة رسمية للمستخدم عبر حسابه في التطبيق من خلال الـ <strong>Public ID</strong> الخاص به، ليتم إدراجه فورياً في المجموعة.
                </div>

                <form onSubmit={handleInviteUser} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      المعرف العام للمستخدم (User Public ID) *
                    </label>
                    <input
                      type="text"
                      value={inviteUserId}
                      onChange={(e) => setInviteUserId(e.target.value)}
                      placeholder="مثال: 01M37Q4JHQBK55TK6RXEBKVVCB"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:outline-none focus:border-[#FD8504] focus:bg-white"
                      required
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="submit"
                      disabled={inviting}
                      className="btn-vista-primary px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 cursor-pointer"
                    >
                      {inviting ? (
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <UserPlusIcon className="w-4 h-4" />
                      )}
                      <span>إرسال الدعوة المباشرة</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tab 3: Transfer Group Ownership (POST /groups/{id}/transfer-ownership) */}
            {membersTab === "transfer" && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  <span className="font-bold text-amber-800 flex items-center gap-1.5 mb-1">
                    <CrownIcon className="w-4 h-4 text-amber-600" />
                    <span>نقل ملكية المجموعة (Transfer Group Ownership):</span>
                  </span>
                  نقل ملكية المجموعة الإدارية إلى مرشد سياحي (Guide) أو مستخدم آخر يمنحه التحكم الكامل بالمجموعة والدردشة والجولات. يمكنك إدخال <strong>Guide Public ID</strong> أو اختياره من الأعضاء.
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      المعرف العام للمالك الجديد (New Owner Public ID / Guide ID) *
                    </label>
                    <input
                      type="text"
                      value={transferTargetUserId}
                      onChange={(e) => setTransferTargetUserId(e.target.value)}
                      placeholder="أدخل المعرف العام للمرشد أو المستخدم الجديد..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:outline-none focus:border-[#FD8504] focus:bg-white"
                    />
                  </div>

                  {members.length > 0 && (
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">
                        أو اختر سريعاً من أعضاء المجموعة المنضمين حالياً:
                      </span>
                      <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 rounded-xl border border-slate-200">
                        {members.map((m) => (
                          <button
                            key={m.public_id}
                            type="button"
                            onClick={() => setTransferTargetUserId(m.user?.public_id || m.public_id)}
                            className="w-full p-2 rounded-lg bg-white hover:bg-orange-50 border border-slate-200 text-right text-xs font-semibold text-slate-800 flex items-center justify-between transition cursor-pointer"
                          >
                            <span>{m.user?.name || "عضو"} ({m.user?.phone || m.user?.public_id?.slice(0, 10)})</span>
                            <span className="text-[10px] text-[#FD8504] font-bold">تحديد</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex items-center justify-end">
                    <button
                      type="button"
                      disabled={transferring || !transferTargetUserId.trim()}
                      onClick={() => handleTransferOwnership()}
                      className="px-5 py-2.5 rounded-xl font-bold text-xs bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {transferring ? (
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <CrownIcon className="w-4 h-4" />
                      )}
                      <span>نقل ملكية المجموعة الآن</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
