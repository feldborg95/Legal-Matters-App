"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, Table2 } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Matter } from "@/lib/types";
import { download, isLive, money, stageLabels, toCsv, toCurrency } from "@/lib/format";
import { Button, Card, PageHeader, Select, Stat, StatusBadge } from "@/components/ui";
import { HBarChart, TrendChart, VBarChart, compactMoney } from "@/components/charts";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function CommercialDashboard() {
  const { state, settings } = useStore();
  const [cur, setCur] = useState(settings.reportingCurrency);
  const [bu, setBu] = useState("");
  const [period, setPeriod] = useState("12");
  const [showTables, setShowTables] = useState(false);
  const fmt = compactMoney(cur);

  const r = useMemo(() => {
    const conv = (m: Matter, amt: number) => toCurrency(amt, m.currency, cur, state.fxToUsd);
    const usd = (amt: number) => toCurrency(amt, "USD", cur, state.fxToUsd);
    const all = state.matters.filter((m) => !bu || m.businessUnit === bu);
    const months = Number(period);
    const since = new Date();
    since.setMonth(since.getMonth() - months);
    const sinceIso = since.toISOString().slice(0, 10);
    const inPeriod = (d?: string) => !!d && (months === 0 || d >= sinceIso);

    const live = all.filter(isLive);
    const sum = (list: Matter[], f: (m: Matter) => number) => list.reduce((s, m) => s + f(m), 0);

    const exposure = sum(live.filter((m) => m.party === "respondent"), (m) => conv(m, m.claimAmount));
    const counterclaimsAgainst = sum(live.filter((m) => m.party === "claimant"), (m) => conv(m, m.counterclaimAmount));
    const pursued = sum(live.filter((m) => m.party === "claimant"), (m) => conv(m, m.claimAmount));
    const reserves = sum(live, (m) => usd(m.reserve));
    const spend = sum(all.filter((m) => isLive(m) || inPeriod(m.closedDate)), (m) => usd(m.legalSpend));
    const budget = sum(all.filter((m) => isLive(m) || inPeriod(m.closedDate)), (m) => usd(m.budget));
    const resolved = all.filter((m) => !isLive(m) && inPeriod(m.closedDate));
    const settledRecovered = sum(resolved.filter((m) => m.party === "claimant" && m.settlementAmount), (m) => conv(m, m.settlementAmount!));
    const opened = all.filter((m) => inPeriod(m.openedDate));

    const byBu = state.lists.businessUnits
      .filter((b) => !bu || b === bu)
      .map((b) => {
        const l = live.filter((m) => m.businessUnit === b);
        return {
          name: b,
          claimant: Math.round(sum(l.filter((m) => m.party === "claimant"), (m) => conv(m, m.claimAmount))),
          respondent: Math.round(sum(l.filter((m) => m.party === "respondent"), (m) => conv(m, m.claimAmount))),
        };
      });

    const spendByBu = state.lists.businessUnits
      .filter((b) => !bu || b === bu)
      .map((b) => {
        const l = all.filter((m) => m.businessUnit === b && (isLive(m) || inPeriod(m.closedDate)));
        return { name: b, budget: Math.round(sum(l, (m) => usd(m.budget))), spend: Math.round(sum(l, (m) => usd(m.legalSpend))) };
      });

    const typeCounts = new Map<string, number>();
    live.forEach((m) => typeCounts.set(m.type, (typeCounts.get(m.type) ?? 0) + 1));
    const sortedTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]);
    const byType = sortedTypes.slice(0, 9).map(([name, count]) => ({ name, count }));
    const otherCount = sortedTypes.slice(9).reduce((s, [, c]) => s + c, 0);
    if (otherCount) byType.push({ name: "Other", count: otherCount });

    const forumCounts = new Map<string, number>();
    live.forEach((m) => forumCounts.set(m.forum, (forumCounts.get(m.forum) ?? 0) + 1));
    const byForum = [...forumCounts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));

    const trend: { name: string; opened: number; resolved: number }[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      trend.push({
        name: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
        opened: all.filter((m) => m.openedDate.startsWith(key)).length,
        resolved: all.filter((m) => m.closedDate?.startsWith(key)).length,
      });
    }

    const top = [...live]
      .sort((a, b) => conv(b, b.claimAmount) - conv(a, a.claimAmount))
      .slice(0, 10)
      .map((m) => ({ m, value: conv(m, m.claimAmount) }));

    return {
      live, exposure, counterclaimsAgainst, pursued, reserves, spend, budget, resolved, settledRecovered, opened,
      byBu, spendByBu, byType, byForum, trend, top,
    };
  }, [state, cur, bu, period]);

  const exportReport = () => {
    download(
      `commercial-report-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(
        r.byBu.map((b, i) => ({
          "Business unit": b.name,
          [`Claims pursued (${cur})`]: b.claimant,
          [`Claims against us (${cur})`]: b.respondent,
          [`Legal budget (${cur})`]: r.spendByBu[i].budget,
          [`Legal spend (${cur})`]: r.spendByBu[i].spend,
          "Live matters": r.live.filter((m) => m.businessUnit === b.name).length,
        })),
      ),
    );
  };

  const periodLabel = period === "0" ? "all time" : `last ${period} months`;

  return (
    <>
      <PageHeader
        title="Commercial dashboard"
        subtitle="Portfolio exposure, legal spend and trends for management reporting."
        actions={
          <>
            <Button onClick={() => setShowTables((v) => !v)}>
              <Table2 size={16} /> {showTables ? "Hide" : "Show"} data tables
            </Button>
            <Button onClick={exportReport}>
              <Download size={16} /> Export report
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Select className="w-auto!" value={bu} onChange={(e) => setBu(e.target.value)}>
          <option value="">All business units</option>
          {state.lists.businessUnits.map((b) => <option key={b}>{b}</option>)}
        </Select>
        <Select className="w-auto!" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="3">Last 3 months</option>
          <option value="6">Last 6 months</option>
          <option value="12">Last 12 months</option>
          <option value="24">Last 24 months</option>
          <option value="0">All time</option>
        </Select>
        <Select className="w-auto!" value={cur} onChange={(e) => setCur(e.target.value as typeof cur)}>
          {Object.keys(state.fxToUsd).map((c) => <option key={c}>{c}</option>)}
        </Select>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Claims against us" value={money(r.exposure, cur, { compact: true })} hint={`+ ${money(r.counterclaimsAgainst, cur, { compact: true })} in counterclaims`} />
        <Stat label="Claims we pursue" value={money(r.pursued, cur, { compact: true })} hint={`${r.live.filter((m) => m.party === "claimant").length} live matters as claimant`} />
        <Stat label="Reserves booked" value={money(r.reserves, cur, { compact: true })} hint={`${r.live.length} live matters`} />
        <Stat
          label="Legal spend vs budget"
          value={money(r.spend, cur, { compact: true })}
          hint={`${r.budget ? Math.round((r.spend / r.budget) * 100) : 0}% of ${money(r.budget, cur, { compact: true })} budget`}
        />
        <Stat label="Opened" value={r.opened.length} hint={periodLabel} />
        <Stat label="Resolved" value={r.resolved.length} hint={periodLabel} />
        <Stat label="Recovered via settlement" value={money(r.settledRecovered, cur, { compact: true })} hint={periodLabel} />
        <Stat
          label="Critical / high priority"
          value={r.live.filter((m) => m.priority === "critical" || m.priority === "high").length}
          hint="Live matters"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={`Live claim value by business unit (${cur})`}>
          <HBarChart
            data={r.byBu}
            series={[{ key: "respondent", label: "Claims against us" }, { key: "claimant", label: "Claims we pursue" }]}
            valueFormat={fmt}
          />
          {showTables && (
            <DataTable
              head={["Business unit", "Against us", "We pursue"]}
              rows={r.byBu.map((b) => [b.name, fmt(b.respondent), fmt(b.claimant)])}
            />
          )}
        </Card>

        <Card title="Matters opened vs resolved – last 12 months">
          <TrendChart data={r.trend} series={[{ key: "opened", label: "Opened" }, { key: "resolved", label: "Resolved" }]} />
          {showTables && <DataTable head={["Month", "Opened", "Resolved"]} rows={r.trend.map((t) => [t.name, t.opened, t.resolved])} />}
        </Card>

        <Card title={`Legal spend vs budget by business unit (${cur})`}>
          <VBarChart
            data={r.spendByBu}
            series={[{ key: "budget", label: "Budget" }, { key: "spend", label: "Spend to date" }]}
            valueFormat={fmt}
          />
          {showTables && <DataTable head={["Business unit", "Budget", "Spend"]} rows={r.spendByBu.map((b) => [b.name, fmt(b.budget), fmt(b.spend)])} />}
        </Card>

        <Card title="Live matters by type">
          <HBarChart data={r.byType} series={[{ key: "count", label: "Matters" }]} categoryWidth={170} height={320} />
          {showTables && <DataTable head={["Type", "Matters"]} rows={r.byType.map((t) => [t.name, t.count])} />}
        </Card>

        <Card title="Live matters by forum">
          <HBarChart data={r.byForum} series={[{ key: "count", label: "Matters" }]} categoryWidth={200} height={300} />
          {showTables && <DataTable head={["Forum", "Matters"]} rows={r.byForum.map((t) => [t.name, t.count])} />}
        </Card>

        <Card title={`Top 10 live matters by claim value (${cur})`}>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">
              {r.top.map(({ m, value }, i) => (
                <tr key={m.id}>
                  <td className="row-pad w-6 text-xs text-muted tabular">{i + 1}</td>
                  <td className="row-pad pr-2">
                    <Link href={`/matters/${m.id}`} className="line-clamp-1 font-medium hover:text-accent">{m.title}</Link>
                    <div className="flex items-center gap-1.5 text-xs text-muted">
                      <StatusBadge status={m.status} /> {stageLabels[m.stage]} · {m.party === "claimant" ? "Claimant" : "Respondent"}
                    </div>
                  </td>
                  <td className="row-pad tabular text-right whitespace-nowrap">{money(value, cur, { compact: true })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}

function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="mt-4 w-full border-t border-line text-xs">
      <thead>
        <tr>{head.map((h, i) => <th key={h} className={`py-1.5 font-medium text-muted ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((row, i) => (
          <tr key={i}>{row.map((c, j) => <td key={j} className={`tabular py-1 ${j ? "text-right" : ""}`}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}
