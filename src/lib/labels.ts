import type { BadgeTone } from "@/components/ui/Badge";

type LabelMap = Record<string, { label: string; tone: BadgeTone }>;

function pick(map: LabelMap, key?: string | null): { label: string; tone: BadgeTone } {
  if (!key) return { label: "—", tone: "neutral" };
  return map[key] || { label: key, tone: "neutral" };
}

export const TRIP_STATUS: LabelMap = {
  upcoming: { label: "قادمة", tone: "info" },
  active: { label: "جارية", tone: "success" },
  completed: { label: "مكتملة", tone: "neutral" },
  cancelled: { label: "ملغاة", tone: "danger" },
};
export const tripStatus = (s?: string | null) => pick(TRIP_STATUS, s);

export const GUIDE_STATUS: LabelMap = {
  pending: { label: "بانتظار المراجعة", tone: "warning" },
  approved: { label: "معتمد", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
};
export const guideStatus = (s?: string | null) => pick(GUIDE_STATUS, s);

export const USER_STATUS: LabelMap = {
  active: { label: "نشط", tone: "success" },
  suspended: { label: "موقوف", tone: "danger" },
};
export const userStatus = (s?: string | null) => pick(USER_STATUS, s);

export const ROLE: LabelMap = {
  regular_user: { label: "مستخدم", tone: "neutral" },
  tour_guide: { label: "مرشد سياحي", tone: "brand" },
  super_admin: { label: "مدير النظام", tone: "info" },
  admin: { label: "مشرف", tone: "info" },
};
export const role = (s?: string | null) => pick(ROLE, s);

export const MEMBER_ROLE: LabelMap = {
  owner: { label: "المالك", tone: "brand" },
  admin: { label: "مشرف", tone: "info" },
  guide: { label: "مرشد", tone: "info" },
  member: { label: "عضو", tone: "neutral" },
};
export const memberRole = (s?: string | null) => pick(MEMBER_ROLE, s);

export const REPORT_STATUS: LabelMap = {
  pending: { label: "جديد", tone: "warning" },
  in_review: { label: "قيد المراجعة", tone: "info" },
  dismissed: { label: "مرفوض", tone: "neutral" },
  actioned: { label: "تم اتخاذ إجراء", tone: "danger" },
};
export const reportStatus = (s?: string | null) => pick(REPORT_STATUS, s);

export const REPORT_REASON: Record<string, string> = {
  harassment: "تحرش أو إساءة",
  spam: "محتوى مزعج",
  hate: "خطاب كراهية",
  violence: "عنف",
  nudity: "محتوى جنسي",
  sexual: "محتوى جنسي",
  misinformation: "معلومات مضللة",
  copyright: "انتهاك حقوق",
  self_harm: "إيذاء النفس",
  other: "سبب آخر",
};
export const reportReason = (s?: string | null) => (s ? REPORT_REASON[s] || s : "—");

export const LIMIT_MODE: LabelMap = {
  inherit: { label: "الافتراضي", tone: "neutral" },
  unlimited: { label: "غير محدود", tone: "success" },
  custom: { label: "حد مخصص", tone: "brand" },
};
export const limitMode = (s?: string | null) => pick(LIMIT_MODE, s);
