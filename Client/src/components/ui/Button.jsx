import { Link } from "react-router-dom";

/**
 * The one button. Pill-shaped, 600 weight, subtle 150ms color change (DESIGN-BRIEF.md).
 *
 *   <Button>Book</Button>                      primary: amber, the single main action on a screen
 *   <Button variant="secondary">…</Button>     outlined, for everything else that matters
 *   <Button variant="ghost">…</Button>         text-only, for low-priority actions
 *   <Button variant="inverse">…</Button>       Midnight, for use on photos and Paper when amber is taken
 *   <Button variant="danger">…</Button>        red, only to confirm something destructive
 *   <Button to="/cars">…</Button>              renders a router Link instead of a <button>
 */
const base =
  "tw:inline-flex tw:items-center tw:justify-center tw:gap-2 tw:rounded-pill tw:border tw:font-semibold " +
  "tw:whitespace-nowrap tw:no-underline tw:select-none tw:transition-colors tw:duration-150 tw:ease-out " +
  "tw:disabled:pointer-events-none tw:disabled:opacity-50 tw:aria-disabled:pointer-events-none tw:aria-disabled:opacity-50";

const variants = {
  primary:
    "tw:border-transparent tw:bg-primary tw:text-on-primary tw:hover:bg-primary-hover tw:hover:text-on-primary",
  secondary:
    "tw:border-border-strong tw:bg-surface tw:text-text tw:hover:border-text tw:hover:text-text",
  ghost: "tw:border-transparent tw:bg-transparent tw:text-text tw:hover:bg-surface-alt tw:hover:text-text",
  inverse:
    "tw:border-transparent tw:bg-inverse tw:text-on-inverse tw:hover:bg-inverse-alt tw:hover:text-on-inverse",
  danger: "tw:border-transparent tw:bg-danger tw:text-white tw:hover:bg-danger/90 tw:hover:text-white",
};

const sizes = {
  sm: "tw:h-9 tw:px-4 tw:text-sm",
  md: "tw:h-11 tw:px-5 tw:text-[0.9375rem]",
  lg: "tw:h-13 tw:px-7 tw:text-base",
};

function Spinner() {
  return (
    <svg className="tw:size-4 tw:animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Button({
  variant = "primary",
  size = "md",
  block = false,
  loading = false,
  to,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}) {
  const classes = [base, variants[variant], sizes[size], block && "tw:w-full", loading && "tw:pointer-events-none tw:cursor-wait", className]
    .filter(Boolean)
    .join(" ");
  const content = (
    <>
      {loading && <Spinner />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        aria-disabled={disabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={disabled ? -1 : undefined}
        {...rest}
      >
        {content}
      </Link>
    );
  }
  return (
    <button
      {...rest}
      type={type}
      className={classes}
      disabled={disabled}
      aria-busy={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : rest.onClick}
    >
      {content}
    </button>
  );
}
