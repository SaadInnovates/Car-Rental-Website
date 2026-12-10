/** Booking status → plain label and pill colours, shared by renter, host and admin views. */
export const BOOKING_STATUS = {
  pending: { label: "Waiting for host", tone: "tw:bg-warning-soft tw:text-warning" },
  approved: { label: "Confirmed", tone: "tw:bg-success-soft tw:text-success" },
  completed: { label: "Completed", tone: "tw:bg-surface-alt tw:text-text" },
  cancelled: { label: "Cancelled", tone: "tw:bg-surface-alt tw:text-text-muted" },
  rejected: { label: "Declined", tone: "tw:bg-surface-alt tw:text-text-muted" },
  expired: { label: "Expired", tone: "tw:bg-surface-alt tw:text-text-muted" },
};
