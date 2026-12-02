import { ModerationReport, Reel } from "@/types";

export { formatDateTime } from "@/lib/format";

export function isReelHidden(r: Reel): boolean {
  if (typeof r.is_hidden === "boolean") return r.is_hidden;
  if (typeof r.hidden === "boolean") return r.hidden;
  if (r.status === "hidden") return true;
  return !!r.hidden_at;
}

export function reportId(r: ModerationReport): string {
  return r.report_id || r.public_id || r.id || "";
}
