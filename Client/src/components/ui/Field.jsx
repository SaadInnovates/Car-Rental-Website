import { useId, useState } from "react";

const control =
  "tw:block tw:w-full tw:rounded-md tw:border tw:border-border-strong tw:bg-surface tw:px-3.5 tw:text-[0.9375rem] tw:text-text " +
  "tw:outline-none tw:transition-colors tw:duration-150 tw:placeholder:text-text-muted tw:hover:border-text-subtle " +
  "tw:focus:border-text tw:focus:ring-2 tw:focus:ring-primary/30 tw:aria-invalid:border-danger " +
  "tw:disabled:cursor-not-allowed tw:disabled:border-border tw:disabled:bg-surface-alt tw:disabled:text-text-muted";

/**
 * Labelled form control. `as="textarea"` for multi-line text; `type="password"` adds a
 * show/hide button. `hint` sits under the control; `error` replaces it and marks the control invalid.
 */
export default function Field({ label, hint, error, as = "input", type, className = "", id, ...props }) {
  const auto = useId();
  const [reveal, setReveal] = useState(false);
  const fieldId = id || auto;
  const noteId = `${fieldId}-note`;
  const note = error || hint;
  const Control = as;
  const isPassword = type === "password";

  return (
    <div className={className}>
      <label htmlFor={fieldId} className="tw:mb-1.5 tw:block tw:text-sm tw:font-semibold tw:text-text">
        {label}
      </label>
      <div className="tw:relative">
        <Control
          id={fieldId}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className={`${control} ${as === "textarea" ? "tw:min-h-28 tw:resize-y tw:py-3" : "tw:h-12"} ${isPassword ? "tw:pr-20" : ""}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            aria-pressed={reveal}
            aria-label={reveal ? "Hide password" : "Show password"}
            className="tw:absolute tw:inset-y-0 tw:right-1.5 tw:my-auto tw:h-9 tw:rounded-sm tw:border-0 tw:bg-transparent tw:px-3 tw:text-sm tw:font-semibold tw:text-text tw:underline tw:underline-offset-4 tw:hover:bg-surface-alt"
          >
            {reveal ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {note && (
        <p id={noteId} className={`tw:mt-1.5 tw:mb-0 tw:text-sm ${error ? "tw:text-danger" : "tw:text-text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
