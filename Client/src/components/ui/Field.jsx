import { useId } from "react";

const control =
  "tw:block tw:w-full tw:rounded-md tw:border tw:border-border-strong tw:bg-surface tw:px-3.5 tw:text-[0.9375rem] tw:text-text " +
  "tw:outline-none tw:transition-colors tw:duration-150 tw:placeholder:text-text-muted tw:hover:border-text-subtle " +
  "tw:focus:border-text tw:focus:ring-2 tw:focus:ring-primary/30 tw:aria-invalid:border-danger";

/**
 * Labelled form control. `as="textarea"` for multi-line text; `hint` sits under the label's
 * control, `error` replaces it and marks the control invalid.
 */
export default function Field({ label, hint, error, as = "input", className = "", id, ...props }) {
  const auto = useId();
  const fieldId = id || auto;
  const noteId = `${fieldId}-note`;
  const note = error || hint;
  const Control = as;

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="tw:mb-1.5 tw:block tw:text-sm tw:font-semibold tw:text-text">
        {label}
      </label>
      <Control
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={`${control} ${as === "textarea" ? "tw:min-h-28 tw:resize-y tw:py-3" : "tw:h-11"}`}
        {...props}
      />
      {note && (
        <p id={noteId} className={`tw:mt-1.5 tw:mb-0 tw:text-sm ${error ? "tw:text-danger" : "tw:text-text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
