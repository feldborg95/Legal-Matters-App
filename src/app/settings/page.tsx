"use client";

import clsx from "clsx";
import { Monitor, Moon, Sun } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Accent, DashboardWidgets, UserSettings } from "@/lib/types";
import { currencies, fmtDate, roleLabels, todayIso } from "@/lib/format";
import { Avatar, Card, Field, PageHeader, Select, Toggle } from "@/components/ui";

const accents: { id: Accent; label: string; color: string }[] = [
  { id: "navy", label: "Navy", color: "#1b64be" },
  { id: "teal", label: "Teal", color: "#0f7b80" },
  { id: "indigo", label: "Indigo", color: "#5140c9" },
  { id: "emerald", label: "Emerald", color: "#0d7a3f" },
  { id: "slate", label: "Slate", color: "#3f4a5a" },
];

const widgetLabels: Record<keyof DashboardWidgets, [string, string]> = {
  kpis: ["Key figures", "Live matters, deadlines and exposure at a glance"],
  deadlines: ["Upcoming deadlines", "Procedural deadlines within your horizon"],
  timeBars: ["Time bars", "Approaching limitation / time bar dates"],
  stageBreakdown: ["Matters by stage", "Where your live matters sit procedurally"],
  watchlist: ["Watchlist", "Matters you have starred"],
  recentActivity: ["Recent activity", "Latest notes on your matters"],
};

export default function SettingsPage() {
  const { currentUser, settings, updateSettings } = useStore();
  const set = <K extends keyof UserSettings>(k: K, v: UserSettings[K]) => updateSettings({ [k]: v } as Partial<UserSettings>);

  return (
    <>
      <PageHeader title="Settings" subtitle="Personalise your Legal Matters experience. Settings are saved per user." />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Profile">
          <div className="flex items-center gap-3">
            <Avatar initials={currentUser.initials} size={48} />
            <div>
              <div className="font-medium">{currentUser.name}</div>
              <div className="text-sm text-muted">{currentUser.title}</div>
              <div className="text-xs text-muted">{currentUser.email} · {roleLabels[currentUser.role]}</div>
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">Name, role and access are managed by an administrator.</p>
        </Card>

        <Card title="Appearance" className="lg:col-span-2">
          <div className="space-y-5">
            <div>
              <div className="mb-2 text-xs font-medium text-muted">Theme</div>
              <div className="inline-flex rounded-lg border border-line p-0.5">
                {([["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor]] as const).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    onClick={() => set("theme", id)}
                    className={clsx("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm", settings.theme === id ? "bg-accent text-accent-ink" : "text-muted hover:text-ink")}
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-medium text-muted">Accent colour</div>
              <div className="flex flex-wrap gap-2">
                {accents.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => set("accent", a.id)}
                    className={clsx("flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm", settings.accent === a.id ? "border-accent ring-2 ring-accent/30" : "border-line")}
                  >
                    <span className="h-4 w-4 rounded-full" style={{ background: a.color }} /> {a.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Density">
                <Select value={settings.density} onChange={(e) => set("density", e.target.value as UserSettings["density"])}>
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact – more rows on screen</option>
                </Select>
              </Field>
              <Field label="Date format">
                <Select value={settings.dateFormat} onChange={(e) => set("dateFormat", e.target.value as UserSettings["dateFormat"])}>
                  {(["d mmm yyyy", "dd-mm-yyyy", "yyyy-mm-dd"] as const).map((f) => (
                    <option key={f} value={f}>{fmtDate(todayIso(), f)}</option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
        </Card>

        <Card title="Working preferences">
          <div className="space-y-4">
            <Field label="Default view in Matters">
              <Select value={settings.defaultMatterScope} onChange={(e) => set("defaultMatterScope", e.target.value as "mine" | "all")}>
                <option value="mine">My matters</option>
                <option value="all">All matters</option>
              </Select>
            </Field>
            <Field label="Reporting currency" hint="Amounts are converted using the FX rates set by your administrator.">
              <Select value={settings.reportingCurrency} onChange={(e) => set("reportingCurrency", e.target.value as UserSettings["reportingCurrency"])}>
                {currencies.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Deadline horizon on dashboard">
              <Select value={settings.deadlineHorizonDays} onChange={(e) => set("deadlineHorizonDays", Number(e.target.value))}>
                {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}
              </Select>
            </Field>
          </div>
        </Card>

        <Card title="Dashboard widgets" className="lg:col-span-2">
          <div className="grid gap-x-8 divide-line sm:grid-cols-2">
            {(Object.keys(widgetLabels) as (keyof DashboardWidgets)[]).map((k) => (
              <Toggle
                key={k}
                label={widgetLabels[k][0]}
                description={widgetLabels[k][1]}
                checked={settings.widgets[k]}
                onChange={(v) => set("widgets", { ...settings.widgets, [k]: v })}
              />
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
