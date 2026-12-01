import type { Currency, Matter, MatterStage, MatterStatus, Priority, Role, UserSettings } from "./types";

export const stageLabels: Record<MatterStage, string> = {
  pre_action: "Pre-action",
  notice: "Notice / Commencement",
  tribunal_constituted: "Tribunal constituted",
  pleadings: "Pleadings",
  disclosure: "Disclosure",
  witness_evidence: "Witness & expert evidence",
  hearing: "Hearing",
  award: "Award / Judgment",
  appeal: "Appeal",
  enforcement: "Enforcement",
  settlement: "Settlement",
};

export const stageOrder = Object.keys(stageLabels) as MatterStage[];

export const statusLabels: Record<MatterStatus, string> = {
  open: "Open",
  on_hold: "On hold",
  settled: "Settled",
  closed: "Closed",
};

export const priorityLabels: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  counsel: "Legal counsel",
  commercial: "Commercial",
  viewer: "Viewer (read-only)",
};

export const currencies: Currency[] = ["USD", "EUR", "GBP", "DKK", "SGD", "NOK"];

export function isLive(m: Matter) {
  return m.status === "open" || m.status === "on_hold";
}

export function toCurrency(amount: number, from: Currency, to: Currency, fx: Record<Currency, number>) {
  if (from === to) return amount;
  return (amount * fx[from]) / fx[to];
}

export function money(amount: number, currency: Currency, opts: { compact?: boolean } = {}) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: opts.compact ? 1 : 0,
    notation: opts.compact ? "compact" : "standard",
  }).format(amount);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(isoDate: string | undefined, format: UserSettings["dateFormat"] = "d mmm yyyy") {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.slice(0, 10).split("-");
  if (format === "yyyy-mm-dd") return `${y}-${m}-${d}`;
  if (format === "dd-mm-yyyy") return `${d}-${m}-${y}`;
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function daysUntil(isoDate: string) {
  const a = Date.parse(todayIso());
  const b = Date.parse(isoDate.slice(0, 10));
  return Math.round((b - a) / 86_400_000);
}

export function relativeDays(isoDate: string) {
  const d = daysUntil(isoDate);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "yesterday";
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function toCsv(rows: Record<string, string | number | undefined>[]) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number | undefined) => {
    const s = v === undefined ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export function download(filename: string, content: string, mime = "text/csv") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
