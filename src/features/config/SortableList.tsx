"use client";

import { DndContext, MouseSensor, TouchSensor, pointerWithin, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CSS } from "@dnd-kit/utilities";
import { useState, type ReactNode } from "react";
import "./config.css";

type Item = { id: string; node: ReactNode };

// Only the summary line starts a drag; the edit form inside an open item keeps its normal text selection and scrolling.
const outsideBody = (event: { nativeEvent: Event }) => {
  const target = event.nativeEvent.target as Element | null;
  const body = target?.closest(".config-item-body");
  return !(body && target?.closest(".sortable-row")?.contains(body));
};
const guarded = <A extends { handler: (event: never, options: never) => boolean }>(activators: A[]): A[] =>
  activators.map((a) => ({ ...a, handler: (event: { nativeEvent: Event }, options: never) => outsideBody(event) && a.handler(event as never, options) }));
class RowMouseSensor extends MouseSensor {
  static activators = guarded(MouseSensor.activators);
}
class RowTouchSensor extends TouchSensor {
  static activators = guarded(TouchSensor.activators);
}

function SortableRow({ id, children }: { id: string; children: ReactNode }) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`sortable-row${isDragging ? " sortable-row--dragging" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
    >
      {children}
    </div>
  );
}

// A vertical list the user reorders by dragging: press and hold on touch, move a few pixels with a mouse.
// `onReorder` receives the full new id order; the list updates immediately and is replaced by the server's order on refresh.
export function SortableList({ items, onReorder }: { items: Item[]; onReorder: (ids: string[]) => void | Promise<void> }) {
  const serverOrder = items.map((i) => i.id).join(",");
  const [order, setOrder] = useState<{ from: string; ids: string[] }>({ from: serverOrder, ids: items.map((i) => i.id) });
  // Adopt the server order whenever it changes (add, delete, move buttons, finished reorder).
  const ids = order.from === serverOrder ? order.ids : items.map((i) => i.id);
  const sensors = useSensors(
    useSensor(RowMouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(RowTouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const next = arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
    setOrder({ from: serverOrder, ids: next });
    void onReorder(next);
  }

  const byId = new Map(items.map((i) => [i.id, i.node]));
  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {ids.map((id) => <SortableRow key={id} id={id}>{byId.get(id)}</SortableRow>)}
      </SortableContext>
    </DndContext>
  );
}
