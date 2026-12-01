"use client";

import Link from "next/link";
import { useMemo } from "react";
import { CalendarClock, Hourglass, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { daysUntil, fmtDate, isLive, money, stageLabels, stageOrder, toCurrency } from "@/lib/format";
import { Card, DueBadge, Empty, PageHeader, PriorityBadge, Stat, StatusBadge, Avatar } from "@/components/ui";

export default function Dashboard() {
  const { state, currentUser, settings } = useStore();
  const { widgets, reportingCurrency: cur, dateFormat, deadlineHorizonDays } = settings;

  const data = useMemo(() => {
    const mine = state.matters.filter((m) => m.ownerId === currentUser.id || m.teamIds.includes(currentUser.id));
    const scope = mine.length || currentUser.role !== "commercial" ? mine : state.matters;
    const live = scope.filter(isLive);
    const deadlines = live
      .flatMap((m) => m.keyDates.filter((k) => !k.done).map((k) => ({ m, k, days: daysUntil(k.date) })))
      .filter((d) => d.days <= deadlineHorizonDays)
      .sort((a, b) => a.days - b.days);
    const timeBars = live
      .filter((m) => m.timeBar)
      .map((m) => ({ m, days: daysUntil(m.timeBar!) }))
      .filter((d) => d.days <= 180)
      .sort((a, b) => a.days - b.days);
    const conv = (amt: number, c: typeof cur) => toCurrency(amt, c, cur, state.fxToUsd);
    const exposure = live
      .filter((m) => m.party === "respondent")
      .reduce((s, m) => s + conv(m.claimAmount, m.currency), 0);
    const recoverable = live
      .filter((m) => m.party === "claimant")
      .reduce((s, m) => s + conv(m.claimAmount, m.currency), 0);
    const byStage = stageOrder
      .map((st) => ({ stage: st, count: live.filter((m) => m.stage === st).length }))
      .filter((x) => x.count > 0);
    const recent = scope
      .flatMap((m) => m.notes.map((n) => ({ m, n })))
      .sort((a, b) => b.n.createdAt.localeCompare(a.n.createdAt))
      .slice(0, 6);
    const watch = state.matters.filter((m) => settings.watchlist.includes(m.id));
    return { scope, live, deadlines, timeBars, exposure, recoverable, byStage, recent, watch, isMine: scope === mine };
  }, [state, currentUser, settings.watchlist, deadlineHorizonDays, cur]);

  const maxStage = Math.max(1, ...data.byStage.map((s) => s.count));
  const hour = new Date().getHours();
  const greeting = hour < 10 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const userName = (id: string) => state.users.find((u) => u.id === id);

  return (
    <>
      <PageHeader
        title={`${greeting}, ${currentUser.name.split(" ")[0]}`}
        subtitle={
          data.isMine
            ? `Your personal overview – ${data.live.length} live matters where you are owner or on the team.`
            : "You are not assigned to matters – showing the full portfolio."
        }
        actions={
          <Link href="/settings" className="text-sm text-accent hover:underline">
            Customise dashboard
          </Link>
        }
      />

      {widgets.kpis && (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Live matters" value={data.live.length} hint={`${data.scope.length - data.live.length} closed / settled`} />
          <Stat
            label={`Deadlines ≤ ${deadlineHorizonDays} days`}
            value={data.deadlines.length}
            hint={`${data.deadlines.filter((d) => d.days < 0).length} overdue`}
          />
          <Stat label="Exposure (as respondent)" value={money(data.exposure, cur, { compact: true })} hint="Claims against us, live matters" />
          <Stat label="Claims we pursue" value={money(data.recoverable, cur, { compact: true })} hint="As claimant, live matters" />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {widgets.deadlines && (
          <Card
            className="lg:col-span-2"
            title={
              <span className="flex items-center gap-2">
                <CalendarClock size={16} /> Upcoming deadlines
              </span>
            }
          >
            {data.deadlines.length === 0 ? (
              <Empty>No open deadlines in the next {deadlineHorizonDays} days.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {data.deadlines.slice(0, 10).map(({ m, k, days }) => (
                  <li key={k.id} className="row-pad flex items-center gap-3">
                    <DueBadge days={days} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{k.label}</div>
                      <Link href={`/matters/${m.id}`} className="block truncate text-xs text-muted hover:text-accent">
                        {m.reference} · {m.title}
                      </Link>
                    </div>
                    <div className="tabular text-right text-xs text-muted">{fmtDate(k.date, dateFormat)}</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {widgets.timeBars && (
          <Card
            title={
              <span className="flex items-center gap-2">
                <Hourglass size={16} /> Time bars approaching
              </span>
            }
          >
            {data.timeBars.length === 0 ? (
              <Empty>No time bars within 180 days.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {data.timeBars.map(({ m, days }) => (
                  <li key={m.id} className="row-pad flex items-center gap-3">
                    <DueBadge days={days} />
                    <Link href={`/matters/${m.id}`} className="min-w-0 flex-1 truncate text-sm hover:text-accent">
                      {m.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {widgets.stageBreakdown && (
          <Card title="Live matters by stage">
            {data.byStage.length === 0 ? (
              <Empty>No live matters.</Empty>
            ) : (
              <ul className="space-y-2.5">
                {data.byStage.map((s) => (
                  <li key={s.stage} title={`${stageLabels[s.stage]}: ${s.count}`}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span>{stageLabels[s.stage]}</span>
                      <span className="tabular text-muted">{s.count}</span>
                    </div>
                    <div className="h-2 rounded bg-surface-2">
                      <div className="h-2 rounded" style={{ width: `${(s.count / maxStage) * 100}%`, background: "var(--series-1)" }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {widgets.watchlist && (
          <Card
            title={
              <span className="flex items-center gap-2">
                <Star size={16} /> Watchlist
              </span>
            }
          >
            {data.watch.length === 0 ? (
              <Empty>Star a matter to follow it here.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {data.watch.map((m) => (
                  <li key={m.id} className="row-pad">
                    <Link href={`/matters/${m.id}`} className="block truncate text-sm font-medium hover:text-accent">
                      {m.title}
                    </Link>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <StatusBadge status={m.status} />
                      <PriorityBadge priority={m.priority} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        {widgets.recentActivity && (
          <Card title="Recent activity" className={widgets.watchlist && widgets.stageBreakdown ? "" : "lg:col-span-2"}>
            <ul className="space-y-3">
              {data.recent.map(({ m, n }) => {
                const author = userName(n.authorId);
                return (
                  <li key={n.id} className="flex gap-3">
                    <Avatar initials={author?.initials ?? "?"} size={26} />
                    <div className="min-w-0">
                      <p className="text-sm">{n.text}</p>
                      <Link href={`/matters/${m.id}`} className="text-xs text-muted hover:text-accent">
                        {m.reference} · {fmtDate(n.createdAt, dateFormat)}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
