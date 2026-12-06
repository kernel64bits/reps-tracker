"use client";

import { useSyncExternalStore } from "react";
import { formatClock, stopwatch } from "./logic";

const subscribe = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};

// Computed from stored timestamps on every tick, so a reload shows the same time.
// `serverNow` is only used for the server render and hydration.
export function Stopwatch({ startedAt, warmupEndedAt, serverNow }: { startedAt: number; warmupEndedAt: number | null; serverNow: number }) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1000) * 1000, () => serverNow);
  const { phase, ms } = stopwatch({ startedAt, warmupEndedAt }, now);
  return (
    <div className="stopwatch" role="timer" aria-label={phase === "warmup" ? "Warmup time" : "Workout time"}>
      <span className="stopwatch-phase">{phase === "warmup" ? "Warmup" : "Workout"}</span>
      <span className="stopwatch-time">{formatClock(ms)}</span>
    </div>
  );
}
