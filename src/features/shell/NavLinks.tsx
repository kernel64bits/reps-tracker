"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useOptimistic, useRef, useState, useTransition } from "react";

const ITEMS = [
  { label: "Home", href: "/" },
  { label: "History", href: "/history" },
  { label: "Stats", href: "/stats" },
  { label: "Config", href: "/config" },
];

const activeHref = (pathname: string) => ITEMS.find((i) => (i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)))?.href;

// The active pill slides to the clicked link at once (optimistic) while the page loads.
export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic(activeHref(pathname));
  const navRef = useRef<HTMLElement>(null);
  const refs = useRef(new Map<string, HTMLAnchorElement>());
  const [pill, setPill] = useState<{ y: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const el = shown ? refs.current.get(shown) : undefined;
      // A hidden copy (sidebar on phone, drawer on laptop) has no height: show no pill there.
      setPill(el && el.offsetHeight > 0 ? { y: el.offsetTop, h: el.offsetHeight } : null);
    };
    measure();
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <nav ref={navRef} aria-label="Main" className="shell-nav">
      {pill && <span className="shell-pill" aria-hidden="true" style={{ transform: `translateY(${pill.y}px)`, height: pill.h }} />}
      <ul className="shell-nav-list">
        {ITEMS.map((item) => {
          const isActive = item.href === shown;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                ref={(el) => {
                  if (el) refs.current.set(item.href, el);
                }}
                className={isActive ? "shell-link shell-link--active" : "shell-link"}
                aria-current={item.href === activeHref(pathname) ? "page" : undefined}
                onClick={(e) => {
                  onNavigate?.();
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  startTransition(() => {
                    setShown(item.href);
                    router.push(item.href);
                  });
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
