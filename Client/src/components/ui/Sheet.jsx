import { useEffect, useId, useRef } from "react";

/**
 * Modal panel: a bottom sheet on phones, a centred dialog on larger screens.
 * Focuses its first control, closes on Escape or a click outside, locks the page behind it and
 * returns focus to whatever opened it.
 *
 *   <Sheet title="Filters" onClose={close} footer={<Button>Show cars</Button>}>…</Sheet>
 */
export default function Sheet({ title, onClose, footer, children, size = "md" }) {
  const titleId = useId();
  const panel = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const opener = document.activeElement;
    const first = panel.current?.querySelector(
      "input, select, textarea, button:not([data-sheet-close]), [href], [tabindex]:not([tabindex='-1'])"
    );
    (first || panel.current)?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && panel.current) {
        // Keep keyboard focus inside the sheet.
        const items = [...panel.current.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")].filter(
          (el) => !el.disabled && el.offsetParent !== null
        );
        if (!items.length) return;
        const [a, z] = [items[0], items[items.length - 1]];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  const width = size === "lg" ? "tw:sm:max-w-2xl" : "tw:sm:max-w-lg";

  return (
    <div className="tw:fixed tw:inset-0 tw:z-(--tw-z-modal) tw:flex tw:items-end tw:justify-center tw:sm:items-center tw:sm:p-5">
      <div className="tw:absolute tw:inset-0 tw:bg-inverse/50" onClick={() => closeRef.current()} aria-hidden="true" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`tw:relative tw:flex tw:max-h-[90dvh] tw:w-full tw:flex-col tw:rounded-t-lg tw:bg-surface tw:shadow-lg tw:outline-none tw:sm:rounded-lg ${width}`}
      >
        <div className="tw:relative tw:flex tw:shrink-0 tw:items-center tw:justify-center tw:border-b tw:border-border tw:px-14 tw:py-4">
          <h2 id={titleId} className="tw:m-0 tw:text-base tw:font-bold">
            {title}
          </h2>
          <button
            type="button"
            data-sheet-close
            onClick={() => closeRef.current()}
            aria-label="Close"
            className="tw:absolute tw:left-3 tw:flex tw:size-9 tw:items-center tw:justify-center tw:rounded-pill tw:border-0 tw:bg-transparent tw:text-text tw:hover:bg-surface-alt"
          >
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>
        <div className="tw:min-h-0 tw:flex-1 tw:overflow-y-auto tw:px-6 tw:py-6">{children}</div>
        {footer && (
          <div className="tw:flex tw:shrink-0 tw:items-center tw:justify-between tw:gap-3 tw:border-t tw:border-border tw:px-6 tw:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
