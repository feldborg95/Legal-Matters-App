"use client";

import clsx from "clsx";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Pencil, Star, Trash2 } from "lucide-react";
import { canEdit, isAdmin, useStore } from "@/lib/store";
import type { MatterStage } from "@/lib/types";
import { daysUntil, fmtDate, isLive, money, stageLabels, stageOrder, toCurrency } from "@/lib/format";
import { Avatar, Button, Card, DueBadge, Empty, PriorityBadge, StatusBadge, Textarea, Pill } from "@/components/ui";

const pipeline: MatterStage[] = stageOrder.filter((s) => s !== "settlement");

export default function MatterDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { state, currentUser, settings, addNote, toggleKeyDate, toggleWatch, deleteMatter } = useStore();
  const [note, setNote] = useState("");
  const m = state.matters.find((x) => x.id === id);
  if (!m) return <Empty>Matter not found. <Link href="/matters" className="text-accent">Back to matters</Link></Empty>;

  const editable = canEdit(currentUser);
  const cur = settings.reportingCurrency;
  const conv = (a: number) => toCurrency(a, m.currency, cur, state.fxToUsd);
  const user = (uid: string) => state.users.find((u) => u.id === uid);
  const watched = settings.watchlist.includes(m.id);
  const spendPct = m.budget ? Math.round((m.legalSpend / m.budget) * 100) : 0;
  const stageIdx = pipeline.indexOf(m.stage);
  const df = settings.dateFormat;
  const keyDates = [...m.keyDates].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <Link href="/matters" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> All matters
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="font-mono text-xs text-muted">{m.reference}</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">{m.title}</h1>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <StatusBadge status={m.status} />
            <PriorityBadge priority={m.priority} />
            <Pill>{m.party === "claimant" ? "We are claimant" : "We are respondent"}</Pill>
            <Pill>{m.businessUnit}</Pill>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => toggleWatch(m.id)}>
            <Star size={16} className={watched ? "fill-amber-400 text-amber-400" : ""} /> {watched ? "Watching" : "Watch"}
          </Button>
          {editable && (
            <Button variant="primary" onClick={() => router.push(`/matters/${m.id}/edit`)}>
              <Pencil size={16} /> Edit
            </Button>
          )}
          {isAdmin(currentUser) && (
            <Button
              variant="danger"
              onClick={() => {
                if (confirm(`Delete ${m.reference}? This cannot be undone.`)) {
                  deleteMatter(m.id);
                  router.push("/matters");
                }
              }}
            >
              <Trash2 size={16} />
            </Button>
          )}
        </div>
      </div>

      {/* Stage tracker */}
      {m.stage !== "settlement" && (
        <Card className="mb-6">
          <ol className="flex gap-1 overflow-x-auto">
            {pipeline.map((s, i) => (
              <li key={s} className="min-w-[90px] flex-1">
                <div className={clsx("h-1.5 rounded-full", i <= stageIdx ? "bg-accent" : "bg-surface-2")} />
                <div className={clsx("mt-1.5 text-[11px] leading-tight", i === stageIdx ? "font-semibold text-ink" : "text-muted")}>
                  {stageLabels[s]}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Overview">
            <p className="mb-4 text-sm">{m.description || <span className="text-muted">No description.</span>}</p>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {[
                ["Matter type", m.type],
                ["Forum", m.forum],
                ["Stage", stageLabels[m.stage]],
                ["Vessel", `${m.vessel || "—"}${m.imo ? ` (IMO ${m.imo})` : ""}`],
                ["Counterparty", m.counterparty || "—"],
                ["External counsel", m.externalCounsel || "—"],
                ["Contract", m.contract || "—"],
                ["Incident date", fmtDate(m.incidentDate, df)],
                ["Opened", fmtDate(m.openedDate, df)],
                ["Closed", fmtDate(m.closedDate, df)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card title="Notes & activity">
            {editable && (
              <form
                className="mb-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!note.trim()) return;
                  addNote(m.id, note.trim());
                  setNote("");
                }}
              >
                <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an update, e.g. outcome of call with counsel, offers received, procedural orders…" />
                <div className="mt-2 flex justify-end">
                  <Button type="submit" variant="primary" disabled={!note.trim()}>Add note</Button>
                </div>
              </form>
            )}
            <ul className="space-y-4">
              {m.notes.map((n) => {
                const a = user(n.authorId);
                return (
                  <li key={n.id} className="flex gap-3">
                    <Avatar initials={a?.initials ?? "?"} />
                    <div>
                      <div className="text-xs text-muted">
                        <span className="font-medium text-ink">{a?.name ?? "Unknown"}</span> · {fmtDate(n.createdAt, df)}
                      </div>
                      <p className="mt-0.5 text-sm whitespace-pre-wrap">{n.text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Financials">
            <dl className="space-y-2.5 text-sm">
              <Row k="Claim" v={money(m.claimAmount, m.currency)} sub={m.currency !== cur ? `≈ ${money(conv(m.claimAmount), cur)}` : undefined} />
              {m.counterclaimAmount > 0 && <Row k="Counterclaim" v={money(m.counterclaimAmount, m.currency)} />}
              {m.settlementAmount !== undefined && <Row k="Settlement" v={money(m.settlementAmount, m.currency)} />}
              <Row k="Reserve" v={money(m.reserve, "USD")} />
            </dl>
            <div className="mt-4 border-t border-line pt-4">
              <div className="mb-1 flex justify-between text-sm">
                <span>Legal spend vs budget</span>
                <span className="tabular">{spendPct}%</span>
              </div>
              <div className="h-2 rounded bg-surface-2">
                <div
                  className="h-2 rounded"
                  style={{ width: `${Math.min(100, spendPct)}%`, background: spendPct > 100 ? "var(--critical)" : spendPct > 85 ? "var(--serious)" : "var(--series-1)" }}
                />
              </div>
              <div className="mt-1 text-xs text-muted tabular">
                {money(m.legalSpend, "USD")} of {money(m.budget, "USD")}
                {spendPct > 100 && " – over budget"}
              </div>
            </div>
          </Card>

          <Card title="Deadlines">
            {m.timeBar && (
              <div className="mb-3 flex items-center justify-between rounded-lg bg-surface-2 p-2.5 text-sm">
                <span className="font-medium">Time bar</span>
                <span className="flex items-center gap-2">
                  <span className="tabular text-xs text-muted">{fmtDate(m.timeBar, df)}</span>
                  {isLive(m) && <DueBadge days={daysUntil(m.timeBar)} />}
                </span>
              </div>
            )}
            {keyDates.length === 0 ? (
              <Empty>No deadlines registered.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {keyDates.map((k) => (
                  <li key={k.id} className="row-pad flex items-center gap-2.5">
                    <input type="checkbox" checked={k.done} disabled={!editable} onChange={() => toggleKeyDate(m.id, k.id)} aria-label="Mark done" />
                    <div className={clsx("min-w-0 flex-1 text-sm", k.done && "text-muted line-through")}>
                      {k.label}
                      <div className="tabular text-xs text-muted">{fmtDate(k.date, df)}</div>
                    </div>
                    {!k.done && <DueBadge days={daysUntil(k.date)} />}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Team">
            <ul className="space-y-2.5">
              {m.teamIds.map((tid) => {
                const u = user(tid);
                if (!u) return null;
                return (
                  <li key={tid} className="flex items-center gap-2.5 text-sm">
                    <Avatar initials={u.initials} />
                    <div>
                      <div className="font-medium">{u.name}{tid === m.ownerId && <span className="ml-1.5 text-xs text-accent">Owner</span>}</div>
                      <div className="text-xs text-muted">{u.title}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function Row({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular text-right">
        {v}
        {sub && <div className="text-xs text-muted">{sub}</div>}
      </dd>
    </div>
  );
}
