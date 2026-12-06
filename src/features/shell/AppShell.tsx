"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Logo } from "@/components/ui";
import { Disconnect } from "./Disconnect";
import { NavLinks } from "./NavLinks";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AppShell({
  user,
  children,
}: {
  user: { name: string };
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [shownPath, setShownPath] = useState(pathname);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  // Close the drawer when the route changes (adjusting state during render, not in an effect).
  if (pathname !== shownPath) {
    setShownPath(pathname);
    setOpen(false);
  }

  // Move focus into the drawer when it opens; return it to the burger when it closes.
  useEffect(() => {
    if (open) {
      closeRef.current?.focus();
    } else if (wasOpen.current) {
      burgerRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  function close() {
    setOpen(false);
  }

  function handleDrawerKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;

    // Keep Tab and Shift+Tab inside the drawer while it is open.
    const drawer = drawerRef.current;
    if (!drawer) return;
    const focusable = Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    const outside = !(active instanceof Node) || !drawer.contains(active);

    if (event.shiftKey) {
      if (outside || active === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (outside || active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <a className="shell-skip" href="#content">
        Skip to content
      </a>

      <aside className="shell-sidebar">
        <div className="shell-brand">
          <Link href="/" className="shell-home" aria-label="Reps tracker home">
            <Logo />
          </Link>
        </div>
        <NavLinks />
      </aside>

      <header className="shell-topbar">
        <button
          ref={burgerRef}
          type="button"
          className="shell-burger"
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="shell-drawer"
          onClick={() => setOpen(true)}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Link href="/" className="shell-home shell-topbar-logo" aria-label="Reps tracker home">
          <Logo />
        </Link>
        <div className="shell-topbar-spacer" />
        <div className="shell-topbar-user">
          <span className="shell-user-name">{user.name}</span>
        </div>
        <Disconnect />
      </header>

      {open ? <div className="shell-backdrop" aria-hidden="true" onClick={close} /> : null}
      <div
        ref={drawerRef}
        id="shell-drawer"
        className={open ? "shell-drawer shell-drawer--open" : "shell-drawer"}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onKeyDown={handleDrawerKeyDown}
      >
        <div className="shell-drawer-header">
          <Link href="/" className="shell-home" aria-label="Reps tracker home" onClick={close}>
            <Logo />
          </Link>
          <button
            ref={closeRef}
            type="button"
            className="shell-close"
            aria-label="Close menu"
            onClick={close}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <NavLinks onNavigate={close} />
        <div className="shell-user">
          <span className="shell-user-name">{user.name}</span>
        </div>
      </div>

      <main id="content" className="shell-content" tabIndex={-1}>
        {children}
      </main>
    </>
  );
}
