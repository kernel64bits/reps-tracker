"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Icon,
  LinkButton,
  Logo,
  RatingSelector,
} from "@/components/ui";

const palette = [
  {
    name: "Violet",
    value: "#6D28D9",
    variable: "--primary",
    role: "Action & selection",
  },
  {
    name: "Ivory",
    value: "#F8F7F4",
    variable: "--background",
    role: "Page background",
  },
  {
    name: "White",
    value: "#FFFFFF",
    variable: "--surface",
    role: "Cards & forms",
  },
  {
    name: "Charcoal",
    value: "#24232B",
    variable: "--text",
    role: "Primary text",
  },
  {
    name: "Slate",
    value: "#64616F",
    variable: "--muted",
    role: "Secondary text",
  },
  {
    name: "Mist",
    value: "#E4E1E8",
    variable: "--border",
    role: "Subtle borders",
  },
];
const entries = [
  {
    number: "01",
    name: "Avery & Morgan",
    initials: "AM",
    section: "Advanced",
    status: "Submitted",
    score: "24.5",
  },
  {
    number: "02",
    name: "Studio Lumière",
    initials: "SL",
    section: "Beginners",
    status: "In progress",
    score: "—",
  },
  {
    number: "03",
    name: "The Motion Collective",
    initials: "MC",
    section: "Advanced",
    status: "Submitted",
    score: "23.0",
  },
  {
    number: "04",
    name: "Jamie Rivera",
    initials: "JR",
    section: "Beginners",
    status: "Pending",
    score: "—",
  },
];
const sections = [
  "Foundations",
  "Actions",
  "Forms",
  "Data display",
  "Feedback",
];
function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="section-number">{number}</span>
        <h2>{title}</h2>
      </div>
      <p>{description}</p>
    </div>
  );
}

export function Showcase() {
  const [score, setScore] = useState(7.5);
  const [musicality, setMusicality] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [filter, setFilter] = useState("All entries");
  const filterRefs = useRef(new Map<string, HTMLButtonElement>());
  const [filterPill, setFilterPill] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = filterRefs.current.get(filter);
    if (el) setFilterPill({ x: el.offsetLeft, w: el.offsetWidth });
  }, [filter]);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const filteredEntries = entries.filter(
    (entry) =>
      (filter === "All entries" ||
        (filter === "Submitted"
          ? entry.status === "Submitted"
          : entry.status !== "Submitted")) &&
      `${entry.name} ${entry.section}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <div className="showcase">
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <header className="showcase-header">
        <Link
          className="brand"
          href="/"
          aria-label="Reps tracker home"
        >
          <Logo />
        </Link>
        <div className="header-meta">
          <span className="header-label">DESIGN SYSTEM</span>
          <Badge tone="violet">v0.1</Badge>
        </div>
      </header>
      <div className="showcase-layout">
        <aside
          className="showcase-sidebar"
          aria-label="Design system navigation"
        >
          <p className="eyebrow">The essentials</p>
          <nav>
            {sections.map((section, index) => (
              <a
                key={section}
                href={`#${section.toLowerCase().replaceAll(" ", "-")}`}
              >
                <span>0{index + 1}</span>
                {section}
              </a>
            ))}
          </nav>
          <div className="sidebar-note">
            <span className="sidebar-dot" />
            Light theme
            <p>
              Calm surfaces.
              <br />A little energy.
            </p>
          </div>
        </aside>
        <main id="content" className="showcase-content">
          <div className="showcase-intro">
            <div>
              <p className="eyebrow">A shared visual language</p>
              <h1>
                Clarity in every move<span>.</span>
              </h1>
              <p className="intro-description">
                Warm neutrals, confident violet, and room to breathe.
                <br className="desktop-break" /> A working collection of the
                pieces that make up our app.
              </p>
            </div>
            <span className="intro-mark" aria-hidden="true">
              <Logo variant="mark" />
            </span>
          </div>
          <div className="demo-note">
            <Icon name="spark" />
            <span>
              Component playground · Everything here uses fictional data. Try
              the controls; changes stay on this page.
            </span>
          </div>

          <section id="foundations" className="showcase-section">
            <SectionHeading
              number="01"
              title="Foundations"
              description="A small palette. A consistent rhythm."
            />
          <Card className="logo-specimens">
            <div>
              <p className="eyebrow">Full logo</p>
              <Logo />
            </div>
            <div className="logo-symbol-specimen">
              <p className="eyebrow">Symbol</p>
              <Logo variant="mark" />
            </div>
          </Card>
          <div className="palette-grid">
              {palette.map((color) => (
                <Card key={color.name} className="swatch">
                  <div
                    className="swatch-color"
                    style={{ background: `var(${color.variable})` }}
                  />
                  <div className="swatch-info">
                    <strong>{color.name}</strong>
                    <code>{color.value}</code>
                    <span>{color.role}</span>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="typography-card">
              <div>
                <p className="eyebrow">Typography</p>
                <p className="type-display">Made to move.</p>
                <p className="type-body">
                  Clear words. Comfortable reading. A little character.
                </p>
              </div>
              <div className="type-numbers">
                <p className="eyebrow">Tabular numbers</p>
                <span>24.50</span>
                <p>Scores that line up beautifully.</p>
              </div>
            </Card>
          </section>

          <section id="actions" className="showcase-section">
            <SectionHeading
              number="02"
              title="Actions"
              description="One clear next step, with quieter alternatives."
            />
            <Card className="component-card">
              <div className="specimen-label">Buttons</div>
              <div className="button-row">
                <Button onClick={() => setSaved(true)}>
                  <Icon name="check" />
                  Save changes
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => dialog.current?.showModal()}
                >
                  Preview dialog
                  <Icon name="arrow" />
                </Button>
                <Button variant="ghost" onClick={() => setSaved(false)}>
                  Reset demo
                </Button>
                <Button
                  variant="danger"
                  onClick={() => dialog.current?.showModal()}
                >
                  Remove entry
                </Button>
                <Button disabled>Unavailable</Button>
                <LinkButton href="#actions" size="large">
                  Large link button
                </LinkButton>
              </div>
              <div className="inline-feedback" role="status">
                {saved ? (
                  <>
                    <Icon name="check" />
                    Demo saved. No data was sent.
                  </>
                ) : (
                  "Try a button to see its behavior."
                )}
              </div>
            </Card>
          </section>

          <section id="forms" className="showcase-section">
            <SectionHeading
              number="03"
              title="Forms"
              description="Clear labels, useful hints, generous touch targets."
            />
            <div className="two-columns">
              <Card className="component-card">
                <div className="specimen-label">Inputs & selection</div>
                <div className="field-stack">
                  <label className="field">
                    Competition name
                    <input
                      className="field-control"
                      placeholder="e.g. Push day"
                    />
                    <span className="field-hint">
                      Choose a name everyone will recognize.
                    </span>
                  </label>
                  <label className="field">
                    Section
                    <select className="field-control" defaultValue="Advanced">
                      <option>Advanced</option>
                      <option>Beginners</option>
                    </select>
                  </label>
                  <label className="field">
                    Email address
                    <input
                      className="field-control"
                      type="email"
                      defaultValue="avery@"
                      aria-invalid="true"
                      aria-describedby="demo-email-error"
                    />
                    <span
                      id="demo-email-error"
                      className="field-hint field-error"
                    >
                      Example error: enter a complete email address.
                    </span>
                  </label>
                  <label className="field">
                    Competition code
                    <input
                      className="field-control"
                      value="AUTUMN-2026"
                      disabled
                      readOnly
                    />
                  </label>
                </div>
              </Card>
              <div className="stacked-cards">
                <Card className="component-card">
                  <div className="specimen-label">Score control</div>
                  <div className="score-title">
                    <span>Technique</span>
                    <span>Out of 10</span>
                  </div>
                  <div className="score-stepper">
                    <Button
                      variant="secondary"
                      aria-label="Decrease technique score"
                      disabled={score === 0}
                      onClick={() =>
                        setScore((value) => Math.max(0, value - 0.5))
                      }
                    >
                      <Icon name="minus" />
                    </Button>
                    <output aria-live="polite" aria-label="Technique score">
                      {score.toFixed(1)}
                    </output>
                    <Button
                      variant="secondary"
                      aria-label="Increase technique score"
                      disabled={score === 10}
                      onClick={() =>
                        setScore((value) => Math.min(10, value + 0.5))
                      }
                    >
                      <Icon name="plus" />
                    </Button>
                  </div>
                  <p className="field-hint">
                    Half-point steps. A clear value at a glance.
                  </p>
                </Card>
                <Card className="component-card">
                  <div className="specimen-label">Preferences</div>
                  <label className="switch-label">
                    <input
                      className="switch"
                      type="checkbox"
                      role="switch"
                      checked={notifications}
                      onChange={(event) =>
                        setNotifications(event.target.checked)
                      }
                    />
                    Show save confirmations
                  </label>
                  <label className="check-label">
                    <input type="checkbox" defaultChecked />
                    Include criterion details in exports
                  </label>
                  <p className="field-hint">
                    Example preferences for this playground only.
                  </p>
                </Card>
                <Card className="component-card">
                  <div className="specimen-label">Rating selector</div>
                  <RatingSelector
                    label="Musicality"
                    name="showcase-musicality"
                    value={musicality}
                    max={5}
                    onChange={setMusicality}
                  />
                  <p className="field-hint">
                    Tap one value. An unscored criterion shows a dash.
                  </p>
                </Card>
              </div>
            </div>
          </section>

          <section id="data-display" className="showcase-section">
            <SectionHeading
              number="04"
              title="Data display"
              description="The details you need, with a clear hierarchy."
            />
            <div className="metric-grid">
              <Card className="metric">
                <p>Performances</p>
                <strong>
                  24<span> / 32</span>
                </strong>
                <span>Ready for judging</span>
              </Card>
              <Card className="metric">
                <p>Sets logged</p>
                <strong>
                  8<span> / 8</span>
                </strong>
                <Badge tone="success">All connected</Badge>
              </Card>
              <Card className="metric metric-accent">
                <p>Section progress</p>
                <strong>
                  75<span>%</span>
                </strong>
                <progress value="75" max="100" aria-label="Section progress">
                  75%
                </progress>
              </Card>
            </div>
            <Card className="table-card">
              <div className="table-toolbar">
                <div>
                  <h3>Performance overview</h3>
                  <p>
                    Push day <span>·</span> Sample entries
                  </p>
                </div>
                <label className="search-field">
                  <span className="sr-only">Search entries</span>
                  <Icon name="search" />
                  <input
                    type="search"
                    placeholder="Search entries…"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </label>
              </div>
              <div
                className="filter-row"
                role="group"
                aria-label="Filter entries"
              >
                {filterPill && <span className="filter-pill" aria-hidden="true" style={{ transform: `translateX(${filterPill.x}px)`, width: filterPill.w }} />}
                {["All entries", "Submitted", "Pending"].map((label) => (
                  <button
                    type="button"
                    className={`filter-button ${filter === label ? "is-active" : ""}`}
                    aria-pressed={filter === label}
                    key={label}
                    ref={(el) => {
                      if (el) filterRefs.current.set(label, el);
                    }}
                    onClick={() => setFilter(label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                className="table-wrap"
                tabIndex={0}
                role="region"
                aria-label="Performance overview table"
              >
                <table className="data-table">
                  <caption className="sr-only">
                    Fictional performances and submission status
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">No.</th>
                      <th scope="col">Performance</th>
                      <th scope="col">Section</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="numeric">
                        Score
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEntries.map((entry) => (
                      <tr key={entry.number}>
                        <td className="row-number">{entry.number}</td>
                        <th scope="row" className="performance-name">
                          <span className="avatar">{entry.initials}</span>
                          {entry.name}
                        </th>
                        <td>{entry.section}</td>
                        <td>
                          <Badge
                            tone={
                              entry.status === "Submitted"
                                ? "success"
                                : entry.status === "In progress"
                                  ? "violet"
                                  : "warning"
                            }
                          >
                            {entry.status}
                          </Badge>
                        </td>
                        <td className="numeric score-cell">{entry.score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!filteredEntries.length && (
                <div className="empty-state">
                  <Icon name="search" />
                  <h3>No matching entries</h3>
                  <p>Try a different name or clear the filters.</p>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setFilter("All entries");
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              )}
              <div className="table-footer" aria-live="polite">
                Showing {filteredEntries.length} of {entries.length} sample
                entries
              </div>
            </Card>
          </section>

          <section id="feedback" className="showcase-section">
            <SectionHeading
              number="05"
              title="Feedback"
              description="Keep people informed, without getting in the way."
            />
            <Card className="component-card">
              <div className="specimen-label">Status labels</div>
              <div className="button-row">
                <Badge>Draft</Badge>
                <Badge tone="violet">In progress</Badge>
                <Badge tone="success">Submitted</Badge>
                <Badge tone="warning">Pending</Badge>
                <Badge tone="danger">Needs attention</Badge>
              </div>
            </Card>
            <div className="feedback-grid">
              <div className="notice notice--success">
                <Icon name="check" />
                <div>
                  <strong>Scores saved</strong>
                  <br />
                  Example confirmation after the server accepts a save.
                </div>
              </div>
              <div className="notice notice--warning">
                <Icon name="spark" />
                <div>
                  <strong>Connection interrupted</strong>
                  <br />
                  Example message: your latest changes have not been submitted.
                </div>
              </div>
            </div>
            <Card className="empty-state">
              <span className="empty-icon">
                <Icon name="plus" />
              </span>
              <h3>A fresh start</h3>
              <p>
                No performances here yet. Your first entry starts the story.
              </p>
              <Button
                variant="secondary"
                onClick={() => dialog.current?.showModal()}
              >
                <Icon name="plus" />
                Add a sample entry
              </Button>
            </Card>
          </section>
          <footer className="showcase-footer">
            <span>Reps tracker</span>
            <span>Design system / 0.1 · Light</span>
          </footer>
        </main>
      </div>
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby="demo-dialog-title"
        aria-describedby="demo-dialog-description"
      >
        <p className="eyebrow">Dialog example</p>
        <h2 id="demo-dialog-title">A moment to confirm.</h2>
        <p id="demo-dialog-description">
          Use a dialog for an action that needs a deliberate choice. This
          example leaves all sample entries intact.
        </p>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              dialog.current?.close();
              setSaved(true);
            }}
          >
            Confirm example
          </Button>
        </div>
      </dialog>
    </div>
  );
}
