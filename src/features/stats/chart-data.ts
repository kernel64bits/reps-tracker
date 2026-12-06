import { RANGES, type RangeKey, type RangeStats } from "./logic";
import type { ChartRow } from "./StatsChart";

const noon = (day: string) => new Date(`${day}T12:00:00Z`);
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

export function chartRows(stats: RangeStats, range: RangeKey, metric: "sessions" | "minutes"): ChartRow[] {
  const weekly = RANGES[range].bucketDays === 7;
  const tip = (day: string) => (weekly ? `Week of ${short.format(noon(day))}` : `${weekday.format(noon(day))} ${short.format(noon(day))}`);
  return stats.buckets.map((b) => ({
    label: range === "7d" ? weekday.format(noon(b.start)) : short.format(noon(b.start)),
    tip: tip(b.start),
    prevTip: tip(b.prevStart),
    current: metric === "sessions" ? b.sessions : Math.round(b.ms / 60000),
    previous: metric === "sessions" ? b.prevSessions : Math.round(b.prevMs / 60000),
  }));
}
