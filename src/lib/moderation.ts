import { ModerationReport, Reel } from "@/types";

export function isReelHidden(r: Reel): boolean {
  if (typeof r.is_hidden === "boolean") return r.is_hidden;
  if (typeof r.hidden === "boolean") return r.hidden;
  if (r.status === "hidden") return true;
  return !!r.hidden_at;
}

export function reportId(r: ModerationReport): string {
  return r.report_id || r.public_id || r.id || "";
}

export function formatDateTime(v?: string | null): string {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
}
