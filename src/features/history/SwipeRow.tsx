"use client";

import { useRef, useState } from "react";
import { DeleteConfirm } from "../config/DeleteButton";
import { deleteSession } from "./actions";
import { DELETE_SESSION_WARNING } from "./messages";
import "./history.css";

const REVEAL = 88; // px, width of the delete button

// Swipe left to reveal a Delete button; tap the row (or swipe right) to close it again.
// Delete then asks for confirmation in place of the row.
export function SwipeRow({ sessionId, children }: { sessionId: string; children: React.ReactNode }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; base: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const open = offset <= -REVEAL / 2;

  function onPointerDown(e: React.PointerEvent) {
    drag.current = { x: e.clientX, y: e.clientY, base: offset, moved: false };
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setOffset(Math.max(-REVEAL, Math.min(0, d.base + dx)));
  }
  function onPointerEnd() {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    setDragging(false);
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 100);
    setOffset((o) => (o <= -REVEAL / 2 ? -REVEAL : 0));
  }
  // A drag must not count as a tap on the link, and a tap on an open row only closes it.
  function onClickCapture(e: React.MouseEvent) {
    if (justDragged.current || open) {
      e.preventDefault();
      e.stopPropagation();
      if (!justDragged.current) setOffset(0);
    }
  }

  function cancel() {
    setConfirming(false);
    setOffset(0);
  }

  if (confirming) {
    return (
      <li className="swipe-row">
        <form action={deleteSession} className="swipe-confirm">
          <input type="hidden" name="session_id" value={sessionId} />
          <DeleteConfirm message={DELETE_SESSION_WARNING} onCancel={cancel} />
        </form>
      </li>
    );
  }

  return (
    <li className="swipe-row">
      <div className="swipe-delete">
        <button type="button" tabIndex={open ? 0 : -1} aria-label="Delete session" onClick={() => setConfirming(true)}>Delete</button>
      </div>
      <div
        className={`swipe-content${dragging ? " swipe-content--dragging" : ""}`}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
      >
        {children}
      </div>
    </li>
  );
}
