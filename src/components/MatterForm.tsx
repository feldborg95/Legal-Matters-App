"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Matter } from "@/lib/types";
import { currencies, priorityLabels, stageLabels, stageOrder, statusLabels, todayIso, uid } from "@/lib/format";
import { Button, Card, Field, Input, Select, Textarea } from "./ui";

export function blankMatter(ownerId: string, defaults: { type: string; forum: string; bu: string }): Matter {
  const year = new Date().getFullYear();
  return {
    id: uid("m"),
    reference: `LM-${year}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    title: "",
    type: defaults.type,
    forum: defaults.forum,
    status: "open",
    stage: "pre_action",
    party: "claimant",
    priority: "medium",
    businessUnit: defaults.bu,
    vessel: "",
    imo: "",
    counterparty: "",
    externalCounsel: "",
    contract: "",
    claimAmount: 0,
    counterclaimAmount: 0,
    currency: "USD",
    reserve: 0,
    legalSpend: 0,
    budget: 0,
    ownerId,
    teamIds: [ownerId],
    incidentDate: todayIso(),
    openedDate: todayIso(),
    keyDates: [],
    notes: [],
    description: "",
    updatedAt: new Date().toISOString(),
  };
}

export function MatterForm({ initial, isNew }: { initial: Matter; isNew: boolean }) {
  const { state, saveMatter } = useStore();
  const router = useRouter();
  const [m, setM] = useState<Matter>(initial);
  const [error, setError] = useState("");
  const set = <K extends keyof Matter>(k: K, v: Matter[K]) => setM((x) => ({ ...x, [k]: v }));
  const num = (v: string) => (v === "" ? 0 : Number(v));
  const counsel = state.users.filter((u) => u.active);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!m.title.trim()) return setError("Title is required.");
    if (state.matters.some((x) => x.reference === m.reference && x.id !== m.id)) return setError("Reference must be unique.");
    const closedLike = m.status === "closed" || m.status === "settled";
    const out: Matter = {
      ...m,
      teamIds: Array.from(new Set([m.ownerId, ...m.teamIds])),
      closedDate: closedLike ? m.closedDate ?? todayIso() : undefined,
    };
    saveMatter(out);
    router.push(`/matters/${out.id}`);
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">{error}</div>}

      <Card title="Matter">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Reference"><Input value={m.reference} onChange={(e) => set("reference", e.target.value)} /></Field>
          <Field label="Title" className="md:col-span-3"><Input value={m.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Demurrage claim – congestion at Santos – MV NORDIC AURORA" /></Field>
          <Field label="Matter type">
            <Select value={m.type} onChange={(e) => set("type", e.target.value)}>
              {state.lists.matterTypes.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Forum">
            <Select value={m.forum} onChange={(e) => set("forum", e.target.value)}>
              {state.lists.forums.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Business unit">
            <Select value={m.businessUnit} onChange={(e) => set("businessUnit", e.target.value)}>
              {state.lists.businessUnits.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Our role">
            <Select value={m.party} onChange={(e) => set("party", e.target.value as Matter["party"])}>
              <option value="claimant">Claimant</option>
              <option value="respondent">Respondent</option>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={m.status} onChange={(e) => set("status", e.target.value as Matter["status"])}>
              {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Stage">
            <Select value={m.stage} onChange={(e) => set("stage", e.target.value as Matter["stage"])}>
              {stageOrder.map((s) => <option key={s} value={s}>{stageLabels[s]}</option>)}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={m.priority} onChange={(e) => set("priority", e.target.value as Matter["priority"])}>
              {Object.entries(priorityLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field label="Owner">
            <Select value={m.ownerId} onChange={(e) => set("ownerId", e.target.value)}>
              {counsel.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </Select>
          </Field>
          <Field label="Team" className="md:col-span-4">
            <div className="flex flex-wrap gap-3 rounded-lg border border-line p-2.5">
              {counsel.map((u) => (
                <label key={u.id} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={m.teamIds.includes(u.id) || m.ownerId === u.id}
                    disabled={m.ownerId === u.id}
                    onChange={(e) => set("teamIds", e.target.checked ? [...m.teamIds, u.id] : m.teamIds.filter((x) => x !== u.id))}
                  />
                  {u.name}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Description" className="md:col-span-4">
            <Textarea rows={3} value={m.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card title="Vessel, parties & contract">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Vessel"><Input value={m.vessel} onChange={(e) => set("vessel", e.target.value.toUpperCase())} /></Field>
          <Field label="IMO no."><Input value={m.imo} inputMode="numeric" maxLength={7} onChange={(e) => set("imo", e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="Counterparty"><Input value={m.counterparty} onChange={(e) => set("counterparty", e.target.value)} /></Field>
          <Field label="External counsel"><Input value={m.externalCounsel} onChange={(e) => set("externalCounsel", e.target.value)} /></Field>
          <Field label="Governing contract" className="md:col-span-4"><Input value={m.contract} onChange={(e) => set("contract", e.target.value)} placeholder="e.g. Time charterparty on amended NYPE 2015 form dated 12 March 2025" /></Field>
        </div>
      </Card>

      <Card title="Financials">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Currency">
            <Select value={m.currency} onChange={(e) => set("currency", e.target.value as Matter["currency"])}>
              {currencies.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Claim amount"><Input type="number" min={0} value={m.claimAmount || ""} onChange={(e) => set("claimAmount", num(e.target.value))} /></Field>
          <Field label="Counterclaim amount"><Input type="number" min={0} value={m.counterclaimAmount || ""} onChange={(e) => set("counterclaimAmount", num(e.target.value))} /></Field>
          <Field label="Settlement amount"><Input type="number" min={0} value={m.settlementAmount ?? ""} onChange={(e) => set("settlementAmount", e.target.value === "" ? undefined : num(e.target.value))} /></Field>
          <Field label="Reserve (USD)" hint="Provision booked for this matter"><Input type="number" min={0} value={m.reserve || ""} onChange={(e) => set("reserve", num(e.target.value))} /></Field>
          <Field label="Legal budget (USD)"><Input type="number" min={0} value={m.budget || ""} onChange={(e) => set("budget", num(e.target.value))} /></Field>
          <Field label="Legal spend to date (USD)"><Input type="number" min={0} value={m.legalSpend || ""} onChange={(e) => set("legalSpend", num(e.target.value))} /></Field>
        </div>
      </Card>

      <Card
        title="Dates & deadlines"
        action={
          <Button type="button" onClick={() => set("keyDates", [...m.keyDates, { id: uid("kd"), label: "", date: todayIso(), done: false }])}>
            <Plus size={14} /> Add deadline
          </Button>
        }
      >
        <div className="mb-4 grid gap-4 md:grid-cols-4">
          <Field label="Incident date"><Input type="date" value={m.incidentDate} onChange={(e) => set("incidentDate", e.target.value)} /></Field>
          <Field label="Opened"><Input type="date" value={m.openedDate} onChange={(e) => set("openedDate", e.target.value)} /></Field>
          <Field label="Time bar" hint="e.g. Hague-Visby 1 year"><Input type="date" value={m.timeBar ?? ""} onChange={(e) => set("timeBar", e.target.value || undefined)} /></Field>
          <Field label="Closed"><Input type="date" value={m.closedDate ?? ""} onChange={(e) => set("closedDate", e.target.value || undefined)} /></Field>
        </div>
        <div className="space-y-2">
          {m.keyDates.map((k, i) => (
            <div key={k.id} className="flex items-center gap-2">
              <input type="checkbox" checked={k.done} title="Done" onChange={(e) => set("keyDates", m.keyDates.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)))} />
              <Input className="flex-1" placeholder="Deadline description" value={k.label} onChange={(e) => set("keyDates", m.keyDates.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <Input className="w-44!" type="date" value={k.date} onChange={(e) => set("keyDates", m.keyDates.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))} />
              <Button type="button" variant="ghost" aria-label="Remove deadline" onClick={() => set("keyDates", m.keyDates.filter((_, j) => j !== i))}>
                <Trash2 size={16} />
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button type="button" onClick={() => router.back()}>Cancel</Button>
        <Button type="submit" variant="primary">{isNew ? "Create matter" : "Save changes"}</Button>
      </div>
    </form>
  );
}
