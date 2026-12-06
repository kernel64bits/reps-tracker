"use client";

import { useEffect, useState } from "react";

// Shown once after the last missing session of the week is finished; the ?streak= param is dropped so a reload does not replay it.
export function StreakCelebration({ weeks }: { weeks: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  if (!open) return null;
  return (
    <>
      <span className="confetti" aria-hidden="true">
        {Array.from({ length: 80 }, (_, i) => (
          <i
            key={i}
            style={{ "--x": `${(i * 37) % 100}%`, "--w": `${6 + (i % 3) * 3}px`, "--h": `${10 + (i % 4) * 3}px`, "--hue": `${i * 47}deg`, "--t": `${1.8 + (i % 5) * 0.25}s`, "--d": `${(i % 12) * 0.08}s` } as React.CSSProperties}
          />
        ))}
      </span>
      <button type="button" className="recap-backdrop" aria-label="Close celebration" onClick={() => setOpen(false)} />
      <div className="recap recap--new streak-pop" role="status">
        <span className="streak-flame" aria-hidden="true">🔥</span>
        <strong className="streak-title">Week complete!</strong>
        <span className="recap-total">
          {weeks} <small>{weeks === 1 ? "week" : "weeks"} in a row</small>
        </span>
        <span className="recap-hint">Tap outside to close</span>
      </div>
    </>
  );
}
