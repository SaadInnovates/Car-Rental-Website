const tones = {
  error: { box: "tw:bg-danger-soft tw:text-danger", icon: "bi-exclamation-circle-fill", role: "alert" },
  success: { box: "tw:bg-success-soft tw:text-success", icon: "bi-check-circle-fill", role: "status" },
  info: { box: "tw:bg-surface-alt tw:text-text", icon: "bi-info-circle-fill", role: "status" },
};

/** Inline message: <Alert tone="error">Couldn't save</Alert>. Errors are announced immediately. */
export default function Alert({ tone = "info", children, className = "" }) {
  const t = tones[tone] ?? tones.info;
  return (
    <div role={t.role} className={`tw:flex tw:gap-2.5 tw:rounded-md tw:px-4 tw:py-3 tw:text-sm tw:leading-relaxed ${t.box} ${className}`}>
      <i className={`bi ${t.icon} tw:mt-px tw:shrink-0`} aria-hidden="true" />
      <div className="tw:min-w-0">{children}</div>
    </div>
  );
}
