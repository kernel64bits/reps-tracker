import { Card, Page } from "@/components/ui";
import { formatMinutes } from "@/features/sessions/logic";
import { chartRows } from "@/features/stats/chart-data";
import { change, parseRange, RANGES, type Change, type RangeKey } from "@/features/stats/logic";
import { getStats } from "@/features/stats/queries";
import { RangeSwitch } from "@/features/stats/RangeSwitch";
import { StatsChart } from "@/features/stats/StatsChart";
import "@/features/stats/stats.css";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const weekFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function Tile({ label, value, delta, previousLabel }: { label: string; value: string; delta: Change | null; previousLabel: string }) {
  return (
    <Card className="stat-tile">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {delta ? (
        <span className={`stat-delta stat-delta--${delta.tone}`}>
          {delta.text} <small>vs {previousLabel}</small>
        </span>
      ) : (
        <span className="stat-delta stat-delta--same">
          <small>nothing in this period or the previous one</small>
        </span>
      )}
    </Card>
  );
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const range: RangeKey = parseRange((await searchParams).range);
  const { user } = await requireSession();
  const { range: stats, streak } = await getStats(getPool(), user.id, range);
  const { label, days } = RANGES[range];
  const previousLabel = `previous ${label}`;
  const thisWeek = streak.weeks[streak.weeks.length - 1];
  return (
    <Page width="default">
      <h1>Stats</h1>

      <Card className="streak-card">
        <div className="streak-head">
          <span className="streak-flame" aria-hidden="true">🔥</span>
          <div>
            <strong className="streak-count">
              {streak.streak} {streak.streak === 1 ? "week" : "weeks"}
            </strong>
            <span className="stat-label">streak · every session done once a week</span>
          </div>
        </div>
        <ol className="streak-dots" aria-label="Last 12 weeks">
          {streak.weeks.map((w) => (
            <li
              key={w.start}
              className={`streak-dot${w.complete ? " streak-dot--done" : w.done > 0 ? " streak-dot--partial" : ""}${w.current ? " streak-dot--current" : ""}`}
              title={`Week of ${weekFormat.format(new Date(`${w.start}T12:00:00Z`))}: ${w.done}/${w.total}`}
            >
              <span className="sr-only">{`Week of ${weekFormat.format(new Date(`${w.start}T12:00:00Z`))}: ${w.done} of ${w.total} sessions`}</span>
            </li>
          ))}
        </ol>
        <p className="field-hint">
          {thisWeek.total === 0 ? "No sessions set up yet." : `This week: ${thisWeek.done}/${thisWeek.total} sessions${thisWeek.complete ? " · complete" : ""}`}
        </p>
      </Card>

      <div className="stats-body">
        <RangeSwitch options={(Object.keys(RANGES) as RangeKey[]).map((key) => ({ key, label: RANGES[key].label }))} active={range} />
      <p className="field-hint">Last {days} days compared with the {days} days before.</p>

      <section className="stats-section" aria-label="Sessions">
        <h2>Sessions</h2>
        <Tile label="Sessions" value={String(stats.current.sessions)} delta={change(stats.current.sessions, stats.previous.sessions)} previousLabel={previousLabel} />
        <Card className="chart-card">
          <StatsChart data={chartRows(stats, range, "sessions")} kind="sessions" label={`Sessions over the last ${label}`} />
        </Card>
      </section>

      <section className="stats-section" aria-label="Time spent">
        <h2>Time spent</h2>
        <div className="stat-tiles">
          <Tile label="Total time" value={formatMinutes(stats.current.ms)} delta={change(stats.current.ms, stats.previous.ms, formatMinutes)} previousLabel={previousLabel} />
          <Tile
            label="Average per session"
            value={stats.current.avgMs == null ? "–" : formatMinutes(stats.current.avgMs)}
            delta={stats.current.avgMs != null && stats.previous.avgMs != null ? change(stats.current.avgMs, stats.previous.avgMs, formatMinutes) : null}
            previousLabel={previousLabel}
          />
        </div>
        <Card className="chart-card">
          <StatsChart data={chartRows(stats, range, "minutes")} kind="minutes" label={`Time spent over the last ${label}`} />
        </Card>
        <p className="field-hint">Time includes the warmup. Auto-closed sessions are not counted in time.</p>
      </section>
      </div>
    </Page>
  );
}
