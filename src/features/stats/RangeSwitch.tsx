"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useOptimistic, useRef, useState, useTransition } from "react";

type Option = { key: string; label: string };

// Period tabs: the active pill slides to the clicked tab immediately (optimistic),
// while the server renders the new range. `data-pending` lets the CSS dim the results meanwhile.
export function RangeSwitch({ options, active }: { options: Option[]; active: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(active);
  const refs = useRef(new Map<string, HTMLAnchorElement>());
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const el = refs.current.get(shown);
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
  }, [shown]);

  return (
    <nav className="range-switch" aria-label="Period" data-pending={pending ? "" : undefined}>
      {pill && <span className="range-pill" aria-hidden="true" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />}
      {options.map(({ key, label }) => (
        <Link
          key={key}
          href={`/stats?range=${key}`}
          ref={(el) => {
            if (el) refs.current.set(key, el);
          }}
          className={key === shown ? "range-link range-link--active" : "range-link"}
          aria-current={key === active ? "page" : undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            startTransition(() => {
              setShown(key);
              router.push(`/stats?range=${key}`, { scroll: false });
            });
          }}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
