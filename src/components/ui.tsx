import Link from "next/link";
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  HTMLAttributes,
  ReactNode,
  SVGProps,
} from "react";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button
      type="button"
      className={`button button--${variant} ${className}`}
      {...props}
    />
  );
}
export function LinkButton({
  variant = "primary",
  size = "default",
  className = "",
  ...props
}: ComponentProps<typeof Link> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "default" | "large";
}) {
  return (
    <Link
      className={`button button--${variant}${size === "large" ? " button--large" : ""} ${className}`.trim()}
      {...props}
    />
  );
}
export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "violet" | "success" | "warning" | "danger";
  children: ReactNode;
}) {
  return (
    <span className={`badge badge--${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {children}
    </span>
  );
}
export function RatingSelector({
  label,
  name,
  value,
  max,
  onChange,
}: {
  label: string;
  name: string;
  value: number | null;
  max: number;
  onChange: (value: number) => void;
}) {
  const options = Array.from({ length: max + 1 }, (_, index) => index);
  return (
    <fieldset className="rating">
      <legend>
        {label}
        <span className="rating-value" aria-hidden="true">
          {value ?? "—"}
        </span>
      </legend>
      <div className="rating-options">
        {options.map((option) => (
          <label className="rating-option" key={option}>
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
export function Card({
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={`card ${className}`} {...props} />;
}
export function Page({
  width = "default",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  width?: "narrow" | "default" | "wide";
}) {
  return <div className={`page page--${width} ${className}`.trim()} {...props} />;
}
export type IconName = "arrow" | "arrowUp" | "arrowDown" | "check" | "plus" | "minus" | "search" | "spark" | "trash";

export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & {
  name: IconName;
}) {
  const paths = {
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
    arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    spark: (
      <path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" />
    ),
    trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

function LogoMark() {
  return <span className="logo-mark" aria-hidden="true" />;
}

export function Logo({
  variant = "full",
  className = "",
}: {
  variant?: "full" | "mark";
  className?: string;
}) {
  return (
    <span
      className={`logo logo--${variant} ${className}`.trim()}
      role={variant === "mark" ? "img" : undefined}
      aria-label={variant === "mark" ? "Reps tracker" : undefined}
    >
      <LogoMark />
      {variant === "full" && (
        <span className="logo-name">
          Reps<span className="logo-description"> / tracker</span>
        </span>
      )}
    </span>
  );
}
