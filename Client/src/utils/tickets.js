/** Support ticket status → label and pill colours, shared by the user and admin views. */
export const TICKET_STATUS = {
  open: { label: "Waiting for support", tone: "tw:bg-warning-soft tw:text-warning" },
  in_progress: { label: "Support replied", tone: "tw:bg-success-soft tw:text-success" },
  closed: { label: "Resolved", tone: "tw:bg-surface-alt tw:text-text-muted" },
};
