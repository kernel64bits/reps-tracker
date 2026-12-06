"use client";

import { useRef, type DetailsHTMLAttributes } from "react";

const EASING = "cubic-bezier(0.3, 0.9, 0.3, 1)";
const DURATION = 300;

// A <details> that opens and closes with a height animation (works in every browser, unlike CSS-only
// approaches). Details sharing a `group` are exclusive: opening one closes the others, animated.
// Pass the summary and the body as children; the whole element is what animates.
export function AnimatedDetails({ group, children, ...rest }: { group?: string } & Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "name">) {
  const ref = useRef<HTMLDetailsElement>(null);
  const running = useRef<Animation | null>(null);

  function animate(el: HTMLDetailsElement, open: boolean) {
    const summary = el.querySelector<HTMLElement>(":scope > summary");
    running.current?.cancel();
    const from = el.offsetHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) el.open = true;
    delete el.dataset.closing;
    if (!open) el.dataset.closing = "";
    // Closed height = the summary plus the element's own borders.
    const closed = summary ? summary.offsetHeight + (el.offsetHeight - el.clientHeight) : 0;
    const to = open ? el.scrollHeight + (el.offsetHeight - el.clientHeight) : closed;
    if (reduced || from === to) {
      if (!open) el.open = false;
      delete el.dataset.closing;
      return;
    }
    el.style.overflow = "hidden";
    const anim = el.animate({ height: [`${from}px`, `${to}px`] }, { duration: DURATION, easing: EASING });
    running.current = anim;
    const done = (finished: boolean) => {
      if (running.current !== anim) return;
      running.current = null;
      el.style.overflow = "";
      if (finished) {
        if (!open) el.open = false;
        delete el.dataset.closing;
      }
    };
    anim.onfinish = () => done(true);
    anim.oncancel = () => done(false);
  }

  return (
    <details
      {...rest}
      ref={ref}
      data-group={group}
      onClick={(e) => {
        rest.onClick?.(e);
        if (e.defaultPrevented || !(e.target as HTMLElement).closest("summary")) return;
        const el = ref.current;
        if (!el || (e.target as HTMLElement).closest("details") !== el) return;
        e.preventDefault();
        const opening = !el.open || "closing" in el.dataset;
        if (opening && group) {
          document.querySelectorAll<HTMLDetailsElement>(`details[data-group="${CSS.escape(group)}"][open]`).forEach((other) => {
            if (other !== el) other.querySelector<HTMLElement>(":scope > summary")?.click();
          });
        }
        animate(el, opening);
      }}
    >
      {children}
    </details>
  );
}
