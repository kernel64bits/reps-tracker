import type { ReactNode } from "react";
import { AnimatedDetails } from "@/components/AnimatedDetails";
import "./config.css";

// One row of a config list: the summary shows the name and a brief description; opening it shows the edit form.
// Items sharing a `group` form an exclusive set, so opening one collapses the others.
export function ConfigItem({ group, title, badge, brief, open, children }: {
  group: string;
  title: string;
  badge?: ReactNode;
  brief: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <AnimatedDetails className="config-item" group={group} open={open}>
      <summary className="config-item-summary">
        <span className="config-item-text">
          <span><strong>{title}</strong>{badge ? <> {badge}</> : null}</span>
          <span className="field-hint">{brief}</span>
        </span>
      </summary>
      <div className="config-item-body">{children}</div>
    </AnimatedDetails>
  );
}
