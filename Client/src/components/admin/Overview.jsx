import { useState } from "react";
import { adminApi } from "../../api";
import Button from "../ui/Button";

const money = (n) => `$${Number(n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function Tile({ label, value, note, onClick }) {
  const body = (
    <>
      <span className="tw:block tw:text-sm tw:text-text-muted">{label}</span>
      <span className="tw:mt-1 tw:block tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight">{value}</span>
      {note && <span className="tw:block tw:text-sm tw:text-text-muted">{note}</span>}
    </>
  );
  const cls = "tw:block tw:w-full tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-5 tw:text-left tw:text-text";
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} tw:transition-colors tw:duration-150 tw:hover:border-text`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Horizontal bars with the count printed on each, so nothing depends on colour or hover. */
function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0);
  return (
    <figure className="tw:m-0 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-5">
      <figcaption className="tw:flex tw:items-baseline tw:justify-between tw:gap-3">
        <span className="tw:font-semibold">{title}</span>
        <span className="tw:text-sm tw:text-text-muted">{total} in total</span>
      </figcaption>
      <dl className="tw:m-0 tw:mt-5 tw:space-y-3">
        {rows.map((r) => (
          <div key={r.label} className="tw:grid tw:grid-cols-[10.5rem_1fr_2.5rem] tw:items-center tw:gap-3 tw:text-sm">
            <dt className="tw:truncate tw:text-text-muted">{r.label}</dt>
            <dd className="tw:m-0 tw:h-3 tw:overflow-hidden tw:rounded-pill tw:bg-surface-alt">
              <div className="tw:h-full tw:rounded-pill tw:bg-chart" style={{ width: `${(r.value / max) * 100}%` }} />
            </dd>
            <dd className="tw:m-0 tw:text-right tw:font-semibold">{r.value}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}

/** Quote every cell so commas or quotes can't break the file, and neutralise spreadsheet formulas. */
const cell = (v) => `"${String(v ?? "").replaceAll('"', '""').replace(/^([=+\-@])/, "'$1")}"`;

async function exportCsv(stats) {
  const [users, bookings] = await Promise.all([adminApi.users({ limit: 100 }), adminApi.bookings({ limit: 100 })]);
  const rows = [
    ["Metric", "Value"],
    ["Users", stats.users?.total],
    ["Cars", stats.cars?.total],
    ["Bookings", stats.bookings?.total],
    ["Revenue (completed trips)", stats.bookings?.revenue],
    [],
    ["Latest 100 users"],
    ["ID", "Name", "Email", "Role", "Joined"],
    ...users.data.map((u) => [u.id, u.name, u.email, u.role, u.created_at?.slice(0, 10)]),
    [],
    ["Latest 100 bookings"],
    ["ID", "Renter", "Car", "Start", "End", "Status", "Total"],
    ...bookings.data.map((b) => [b.id, b.renter_name, `${b.brand} ${b.model}`, b.start_date, b.end_date, b.status, b.total_price]),
  ];
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8;" }));
  Object.assign(document.createElement("a"), { href: url, download: `autoinnovates-${new Date().toISOString().slice(0, 10)}.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Overview({ stats, go }) {
  const [exporting, setExporting] = useState(false);
  const u = stats.users ?? {};
  const c = stats.cars ?? {};
  const b = stats.bookings ?? {};
  const t = stats.tickets ?? {};

  return (
    <div className="tw:space-y-6">
      <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:lg:grid-cols-4">
        <Tile label="People" value={u.total ?? 0} note={`${u.new_last_30_days ?? 0} joined in the last 30 days`} onClick={() => go("users")} />
        <Tile label="Cars" value={c.total ?? 0} note={`${c.available ?? 0} listed right now`} onClick={() => go("cars")} />
        <Tile label="Bookings" value={b.total ?? 0} note={`${b.pending ?? 0} waiting for a host`} onClick={() => go("bookings")} />
        <Tile label="Revenue" value={money(b.revenue)} note="From completed trips" />
      </div>

      {(t.open ?? 0) > 0 && (
        <button
          type="button"
          onClick={() => go("tickets")}
          className="tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-lg tw:border tw:border-primary tw:bg-primary-soft tw:px-5 tw:py-4 tw:text-left tw:text-text"
        >
          <i className="bi bi-chat-square-dots tw:text-xl" aria-hidden="true" />
          <span className="tw:flex-1 tw:font-semibold">
            {t.open} support request{t.open === 1 ? " is" : "s are"} waiting for a reply
          </span>
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      )}

      <div className="tw:grid tw:gap-4 tw:lg:grid-cols-2">
        <Bars
          title="Bookings by status"
          rows={[
            { label: "Waiting for host", value: b.pending ?? 0 },
            { label: "Confirmed", value: b.approved ?? 0 },
            { label: "Completed", value: b.completed ?? 0 },
            { label: "Cancelled or declined", value: b.cancelled ?? 0 },
          ]}
        />
        <Bars
          title="People by role"
          rows={[
            { label: "Renters", value: u.users ?? 0 },
            { label: "Hosts", value: u.hosts ?? 0 },
            { label: "Admins", value: u.admins ?? 0 },
          ]}
        />
      </div>

      <div>
        <Button
          variant="secondary"
          loading={exporting}
          onClick={async () => {
            setExporting(true);
            await exportCsv(stats).catch(() => {});
            setExporting(false);
          }}
        >
          <i className="bi bi-download" aria-hidden="true" /> Download CSV
        </Button>
        <p className="tw:mt-2 tw:mb-0 tw:text-sm tw:text-text-muted">Totals plus the latest 100 users and bookings.</p>
      </div>
    </div>
  );
}
