import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../../api";
import { BOOKING_STATUS } from "../../utils/bookings";
import Chip from "../ui/Chip";
import { Confirm, ListBody, Pager, Pill, Table } from "./parts";
import { td, tr } from "./styles";
import { useList } from "./useList";

const FILTERS = [
  { key: "", label: "All" },
  { key: "pending", label: "Waiting for host" },
  { key: "approved", label: "Confirmed" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Declined" },
  { key: "expired", label: "Expired" },
];
const day = (s) => new Date(`${s}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const year = (s) => new Date(`${s}T00:00:00`).getFullYear();

function payment(b) {
  if (!b.payment_status) return b.status === "approved" ? "Not paid yet" : "";
  const how = b.payment_method === "card" ? "Card" : "Cash";
  return `${how} · ${b.payment_status}`;
}

export default function BookingsTab({ notify }) {
  const [status, setStatus] = useState("");
  const list = useList(adminApi.bookings, { status: status || undefined });
  const [cancelling, setCancelling] = useState(null);

  return (
    <>
      <div className="tw:-mx-5 tw:mb-5 tw:flex tw:gap-2 tw:overflow-x-auto tw:px-5 tw:py-1 tw:[scrollbar-width:none] tw:md:mx-0 tw:md:flex-wrap tw:md:px-0" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Chip key={f.key} active={status === f.key} onClick={() => setStatus(f.key)}>
            {f.label}
          </Chip>
        ))}
      </div>

      <ListBody list={list} empty="No bookings with this status.">
        <Table head={["Booking", "People", "Dates", { label: "Total", right: true }, "Status", { label: "", right: true }]}>
          {list.rows.map((b) => {
            const s = BOOKING_STATUS[b.status] ?? { label: b.status };
            const canCancel = ["pending", "approved"].includes(b.status);
            return (
              <tr key={b.id} className={tr}>
                <td className={td}>
                  <Link to={`/cars/${b.car_id}`} className="tw:font-semibold tw:text-text tw:no-underline tw:hover:underline">
                    {b.brand} {b.model}
                  </Link>
                  <p className="tw:m-0 tw:text-sm tw:text-text-muted">#{b.id}</p>
                </td>
                <td className={`${td} tw:text-sm`}>
                  <p className="tw:m-0">
                    <span className="tw:text-text-muted">Renter</span> {b.renter_name}
                  </p>
                  <p className="tw:m-0">
                    <span className="tw:text-text-muted">Host</span> {b.host_name}
                  </p>
                </td>
                <td className={`${td} tw:text-sm tw:whitespace-nowrap`}>
                  {day(b.start_date)} – {day(b.end_date)}, {year(b.end_date)}
                  <p className="tw:m-0 tw:text-text-muted">
                    {b.days} day{b.days === 1 ? "" : "s"}
                  </p>
                </td>
                <td className={`${td} tw:md:text-right tw:whitespace-nowrap`}>
                  <span className="tw:font-semibold">${Number(b.total_price).toFixed(2)}</span>
                  {payment(b) && <p className="tw:m-0 tw:text-sm tw:text-text-muted tw:capitalize">{payment(b)}</p>}
                </td>
                <td className={td}>
                  <Pill tone={s.tone}>{s.label}</Pill>
                </td>
                <td className={`${td} tw:md:text-right`}>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelling(b)}
                      className="tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:font-semibold tw:text-danger tw:underline tw:underline-offset-4"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      </ListBody>
      <Pager list={list} />

      {cancelling && (
        <Confirm
          title={`Cancel booking #${cancelling.id}?`}
          action="Cancel booking"
          onClose={() => setCancelling(null)}
          onConfirm={async () => {
            await adminApi.cancelBooking(cancelling.id);
            list.reload();
            notify(`Booking #${cancelling.id} cancelled.`);
          }}
        >
          <p className="tw:m-0">
            {cancelling.renter_name}'s booking of the {cancelling.brand} {cancelling.model} will show as cancelled for the renter and the host. A card payment is
            refunded. Trips that have already started can't be cancelled.
          </p>
        </Confirm>
      )}
    </>
  );
}
