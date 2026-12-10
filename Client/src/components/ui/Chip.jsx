/** Toggle pill for filters: Midnight when active. */
export default function Chip({ active, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`tw:inline-flex tw:h-10 tw:shrink-0 tw:items-center tw:gap-2 tw:rounded-pill tw:border tw:px-4 tw:text-sm tw:font-medium tw:whitespace-nowrap tw:transition-colors tw:duration-150 ${
        active
          ? "tw:border-text tw:bg-inverse tw:text-on-inverse"
          : "tw:border-border-strong tw:bg-surface tw:text-text tw:hover:border-text"
      } ${className}`}
    >
      {children}
    </button>
  );
}
