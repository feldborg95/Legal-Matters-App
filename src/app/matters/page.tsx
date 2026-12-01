"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Plus, Star } from "lucide-react";
import { canEdit, useStore } from "@/lib/store";
import type { Matter } from "@/lib/types";
import {
  daysUntil, download, fmtDate, isLive, money, stageLabels, stageOrder, statusLabels, toCsv, toCurrency,
} from "@/lib/format";
import { Avatar, Button, DueBadge, Empty, Input, PageHeader, PriorityBadge, Select, StatusBadge } from "@/components/ui";

type SortKey = "reference" | "title" | "type" | "stage" | "priority" | "amount" | "deadline" | "owner";

const priorityRank = { low: 0, medium: 1, high: 2, critical: 3 };

function nextDeadline(m: Matter) {
  const open = m.keyDates.filter((k) => !k.done).map((k) => k.date).sort();
  return open[0];
}

function MattersInner() {
  const { state, currentUser, settings, toggleWatch } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const cur = settings.reportingCurrency;

  const [scope, setScope] = useState<"mine" | "all">((params.get("scope") as "mine" | "all") ?? settings.defaultMatterScope);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "live");
  const [type, setType] = useState("");
  const [forum, setForum] = useState("");
  const [bu, setBu] = useState(params.get("bu") ?? "");
  const [stage, setStage] = useState("");
  const [owner, setOwner] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "deadline", dir: 1 });

  const ownerName = (id: string) => state.users.find((u) => u.id === id)?.name ?? "—";

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = state.matters.filter((m) => {
      if (scope === "mine" && m.ownerId !== currentUser.id && !m.teamIds.includes(currentUser.id)) return false;
      if (status === "live" && !isLive(m)) return false;
      if (status && status !== "live" && status !== "any" && m.status !== status) return false;
      if (type && m.type !== type) return false;
      if (forum && m.forum !== forum) return false;
      if (bu && m.businessUnit !== bu) return false;
      if (stage && m.stage !== stage) return false;
      if (owner && m.ownerId !== owner) return false;
      if (needle) {
        const hay = [m.reference, m.title, m.vessel, m.imo, m.counterparty, m.externalCounsel, m.type, m.forum].join(" ").toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
    const val = (m: Matter): string | number => {
      switch (sort.key) {
        case "reference": return m.reference;
        case "title": return m.title;
        case "type": return m.type;
        case "stage": return stageOrder.indexOf(m.stage);
        case "priority": return priorityRank[m.priority];
        case "amount": return toCurrency(m.claimAmount, m.currency, cur, state.fxToUsd);
        case "deadline": return nextDeadline(m) ?? "9999";
        case "owner": return ownerName(m.ownerId);
      }
    };
    return [...list].sort((a, b) => {
      const va = val(a), vb = val(b);
      return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, currentUser.id, scope, q, status, type, forum, bu, stage, owner, sort, cur]);

  const total = rows.reduce((s, m) => s + toCurrency(m.claimAmount, m.currency, cur, state.fxToUsd), 0);

  const exportCsv = () => {
    download(
      `matters-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(
        rows.map((m) => ({
          Reference: m.reference,
          Title: m.title,
          Type: m.type,
          Forum: m.forum,
          Stage: stageLabels[m.stage],
          Status: statusLabels[m.status],
          Role: m.party,
          Priority: m.priority,
          "Business unit": m.businessUnit,
          Vessel: m.vessel,
          IMO: m.imo,
          Counterparty: m.counterparty,
          "External counsel": m.externalCounsel,
          Currency: m.currency,
          "Claim amount": m.claimAmount,
          [`Claim amount (${cur})`]: Math.round(toCurrency(m.claimAmount, m.currency, cur, state.fxToUsd)),
          "Legal spend (USD)": m.legalSpend,
          Owner: ownerName(m.ownerId),
          Opened: m.openedDate,
          "Time bar": m.timeBar,
          "Next deadline": nextDeadline(m),
        })),
      ),
    );
  };

  const Th = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={clsx("px-3 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted", className)}>
      <button
        className="inline-flex items-center gap-1 hover:text-ink"
        onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))}
      >
        {children}
        {sort.key === k && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
      </button>
    </th>
  );

  return (
    <>
      <PageHeader
        title="Matters"
        subtitle={`${rows.length} matters · total claim value ${money(total, cur, { compact: true })}`}
        actions={
          <>
            <Button onClick={exportCsv}>
              <Download size={16} /> Export CSV
            </Button>
            {canEdit(currentUser) && (
              <Button variant="primary" onClick={() => router.push("/matters/new")}>
                <Plus size={16} /> New matter
              </Button>
            )}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
          {(["mine", "all"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={clsx(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                scope === s ? "bg-accent text-accent-ink" : "text-muted hover:text-ink",
              )}
            >
              {s === "mine" ? "My matters" : "All matters"}
            </button>
          ))}
        </div>
        <Input className="w-60!" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select className="w-auto!" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="live">Live (open + on hold)</option>
          <option value="any">Any status</option>
          {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select className="w-auto!" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {state.lists.matterTypes.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select className="w-auto!" value={forum} onChange={(e) => setForum(e.target.value)}>
          <option value="">All forums</option>
          {state.lists.forums.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select className="w-auto!" value={bu} onChange={(e) => setBu(e.target.value)}>
          <option value="">All business units</option>
          {state.lists.businessUnits.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select className="w-auto!" value={stage} onChange={(e) => setStage(e.target.value)}>
          <option value="">All stages</option>
          {stageOrder.map((s) => <option key={s} value={s}>{stageLabels[s]}</option>)}
        </Select>
        {scope === "all" && (
          <Select className="w-auto!" value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">All owners</option>
            {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        )}
      </div>

      {rows.length === 0 ? (
        <Empty>No matters match your filters.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="border-b border-line bg-surface-2">
              <tr>
                <th className="w-8" />
                <Th k="reference">Ref.</Th>
                <Th k="title">Matter</Th>
                <Th k="type">Type / forum</Th>
                <Th k="stage">Stage</Th>
                <Th k="amount" className="text-right">Claim</Th>
                <Th k="deadline">Next deadline</Th>
                <Th k="owner">Owner</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((m) => {
                const nd = nextDeadline(m);
                const watched = settings.watchlist.includes(m.id);
                return (
                  <tr key={m.id} className="hover:bg-surface-2">
                    <td className="pl-3">
                      <button onClick={() => toggleWatch(m.id)} aria-label={watched ? "Remove from watchlist" : "Add to watchlist"}>
                        <Star size={16} className={watched ? "fill-amber-400 text-amber-400" : "text-muted"} />
                      </button>
                    </td>
                    <td className="row-pad px-3 font-mono text-xs whitespace-nowrap">{m.reference}</td>
                    <td className="row-pad min-w-[240px] max-w-[360px] px-3">
                      <Link href={`/matters/${m.id}`} className="font-medium hover:text-accent">
                        {m.title}
                      </Link>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                        <StatusBadge status={m.status} />
                        <PriorityBadge priority={m.priority} />
                        <span className="truncate">{m.party === "claimant" ? "Claimant" : "Respondent"} v. {m.counterparty}</span>
                      </div>
                    </td>
                    <td className="row-pad min-w-[170px] px-3">
                      <div>{m.type}</div>
                      <div className="text-xs text-muted">{m.forum}</div>
                    </td>
                    <td className="row-pad min-w-[120px] px-3">{stageLabels[m.stage]}</td>
                    <td className="row-pad tabular px-3 text-right whitespace-nowrap">
                      <div>{money(m.claimAmount, m.currency)}</div>
                      {m.currency !== cur && (
                        <div className="text-xs text-muted">≈ {money(toCurrency(m.claimAmount, m.currency, cur, state.fxToUsd), cur, { compact: true })}</div>
                      )}
                    </td>
                    <td className="row-pad px-3 whitespace-nowrap">
                      {nd ? (
                        <div className="flex flex-col items-start gap-0.5">
                          <DueBadge days={daysUntil(nd)} />
                          <span className="tabular text-xs text-muted">{fmtDate(nd, settings.dateFormat)}</span>
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="row-pad px-3" title={ownerName(m.ownerId)}>
                      <Avatar initials={state.users.find((u) => u.id === m.ownerId)?.initials ?? "?"} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Keyed() {
  const params = useSearchParams();
  return <MattersInner key={params.toString()} />;
}

export default function MattersPage() {
  return (
    <Suspense>
      <Keyed />
    </Suspense>
  );
}
