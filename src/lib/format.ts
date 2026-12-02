// Arabic labels with Latin digits read cleaner in an admin UI.
const LOCALE = "ar-EG-u-nu-latn";

function toDate(v?: string | null): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function formatDate(v?: string | null): string {
  const d = toDate(v);
  return d ? d.toLocaleDateString(LOCALE, { year: "numeric", month: "short", day: "numeric" }) : v || "—";
}

export function formatDateTime(v?: string | null): string {
  const d = toDate(v);
  return d
    ? d.toLocaleString(LOCALE, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : v || "—";
}

export function formatTime(v?: string | null): string {
  const d = toDate(v);
  return d ? d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }) : "—";
}

export function formatDayHeading(v?: string | null): string {
  const d = toDate(v);
  return d ? d.toLocaleDateString(LOCALE, { weekday: "long", month: "long", day: "numeric" }) : "—";
}

export function formatNumber(n?: number | null): string {
  return typeof n === "number" ? n.toLocaleString(LOCALE) : "—";
}

export function shortId(id?: string | null, size = 8): string {
  if (!id) return "—";
  return id.length > size + 2 ? `${id.slice(0, size)}…` : id;
}

export function initials(name?: string | null): string {
  if (!name?.trim()) return "؟";
  const parts = name.trim().split(/\s+/);
  // Arabic letters change shape when joined, so a single initial reads cleaner.
  if (/[؀-ۿ]/.test(parts[0])) return parts[0][0];
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
}
