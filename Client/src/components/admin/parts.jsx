import { useState } from "react";
import Alert from "../ui/Alert";
import Button from "../ui/Button";
import Sheet from "../ui/Sheet";

export function Pill({ tone = "tw:bg-surface-alt tw:text-text", children }) {
  return <span className={`tw:inline-block tw:rounded-pill tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold tw:whitespace-nowrap ${tone}`}>{children}</span>;
}

export function SearchBox({ value, onChange, label }) {
  return (
    <label className="tw:relative tw:block tw:w-full tw:sm:max-w-xs">
      <span className="tw:sr-only">{label}</span>
      <i className="bi bi-search tw:pointer-events-none tw:absolute tw:top-1/2 tw:left-3.5 tw:-translate-y-1/2 tw:text-text-muted" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className="tw:h-11 tw:w-full tw:rounded-pill tw:border tw:border-border-strong tw:bg-surface tw:pr-4 tw:pl-10 tw:text-[0.9375rem] tw:outline-none tw:placeholder:text-text-muted tw:focus:border-text tw:focus:ring-2 tw:focus:ring-primary/30"
      />
    </label>
  );
}

export function Pager({ list }) {
  const { meta, page, goTo, loading } = list;
  if (!meta || meta.totalPages <= 1) return meta?.total ? <p className="tw:mt-4 tw:mb-0 tw:text-sm tw:text-text-muted">{meta.total} in total</p> : null;
  return (
    <nav className="tw:mt-6 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3" aria-label="Pages">
      <span className="tw:text-sm tw:text-text-muted">
        Page {page} of {meta.totalPages} · {meta.total} in total
      </span>
      <div className="tw:flex tw:gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => goTo(page - 1)}>
          <i className="bi bi-chevron-left" aria-hidden="true" /> Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= meta.totalPages || loading} onClick={() => goTo(page + 1)}>
          Next <i className="bi bi-chevron-right" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

/** Rows of a list: skeletons while loading, an error, an empty message, or the children. */
export function ListBody({ list, empty, children }) {
  if (list.error && !list.rows.length) return <Alert tone="error">{list.error}</Alert>;
  if (list.loading && !list.rows.length) {
    return (
      <div className="tw:space-y-2" aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="tw:h-16 tw:animate-pulse tw:rounded-md tw:bg-surface-alt" />
        ))}
      </div>
    );
  }
  if (!list.rows.length) {
    return <p className="tw:m-0 tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-12 tw:text-center tw:text-text-muted">{empty}</p>;
  }
  return (
    <div className={`tw:transition-opacity tw:duration-150 ${list.loading ? "tw:opacity-60" : ""}`} aria-busy={list.loading}>
      {list.error && (
        <Alert tone="error" className="tw:mb-3">
          {list.error}
        </Alert>
      )}
      {children}
    </div>
  );
}

/** Table shell: a real table from md up; on phones each row becomes a card (cells carry data-label). */
export function Table({ head, children }) {
  return (
    <div className="tw:overflow-hidden tw:rounded-lg tw:border tw:border-border tw:bg-surface">
      <table className="tw:w-full tw:border-collapse tw:text-left tw:text-[0.9375rem] tw:max-md:block">
        <thead className="tw:max-md:hidden">
          <tr className="tw:border-b tw:border-border tw:text-sm tw:text-text-muted">
            {head.map((h, i) => (
              <th key={i} scope="col" className={`tw:px-4 tw:py-3 tw:font-medium ${h.right ? "tw:text-right" : ""}`}>
                {h.label ?? h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="tw:max-md:block tw:max-md:divide-y tw:max-md:divide-border">{children}</tbody>
      </table>
    </div>
  );
}


/** Confirmation dialog for destructive admin actions; shows the server's refusal if there is one. */
export function Confirm({ title, children, action, danger = true, disabled = false, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <div className="tw:flex tw:justify-end tw:gap-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} disabled={disabled} onClick={go}>
            {action}
          </Button>
        </div>
      }
    >
      <div className="tw:space-y-4">
        {children}
        {error && <Alert tone="error">{error}</Alert>}
      </div>
    </Sheet>
  );
}
