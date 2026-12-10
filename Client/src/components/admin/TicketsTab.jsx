import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../../api";
import { TICKET_STATUS } from "../../utils/tickets";
import Chip from "../ui/Chip";
import { ListBody, Pager, Pill } from "./parts";
import { useList } from "./useList";

const FILTERS = [
  { key: "open", label: "Needs a reply" },
  { key: "in_progress", label: "Replied" },
  { key: "closed", label: "Resolved" },
];
const when = (d) => new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function TicketsTab({ counts = {} }) {
  const [status, setStatus] = useState("open");
  const list = useList(adminApi.tickets, { status });

  return (
    <>
      <div className="tw:mb-5 tw:flex tw:flex-wrap tw:gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Chip key={f.key} active={status === f.key} onClick={() => setStatus(f.key)}>
            {f.label}
            {counts[f.key] ? ` · ${counts[f.key]}` : ""}
          </Chip>
        ))}
      </div>

      <ListBody list={list} empty={status === "open" ? "Nothing waiting. Every request has a reply." : "No requests here."}>
        <ul className="tw:m-0 tw:list-none tw:space-y-2 tw:p-0">
          {list.rows.map((t) => {
            const s = TICKET_STATUS[t.status] ?? { label: t.status };
            return (
              <li key={t.id}>
                <Link
                  to={`/admin/tickets/${t.id}`}
                  className="tw:group tw:flex tw:items-center tw:gap-4 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-4 tw:text-text tw:no-underline tw:transition-colors tw:duration-150 tw:hover:border-text"
                >
                  <div className="tw:min-w-0 tw:flex-1">
                    <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-1">
                      <Pill tone={s.tone}>{s.label}</Pill>
                      <span className="tw:text-sm tw:text-text-muted">
                        #{t.id} · {t.user_name} · {when(t.updated_at)}
                      </span>
                    </div>
                    <p className="tw:mt-2 tw:mb-0 tw:truncate tw:font-semibold">{t.subject}</p>
                    <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{t.message}</p>
                  </div>
                  <span className="tw:hidden tw:shrink-0 tw:text-sm tw:font-semibold tw:sm:block">{t.status === "open" ? "Reply" : "Open"}</span>
                  <i className="bi bi-chevron-right tw:text-text-muted tw:transition-transform tw:duration-150 tw:group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </ListBody>
      <Pager list={list} />
    </>
  );
}
