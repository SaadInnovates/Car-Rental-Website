import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { meApi } from "../api";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import { TICKET_STATUS } from "../utils/tickets";


const when = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** /support: the signed-in user's support tickets. */
const MyTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Help · AutoInnovates";
  }, []);

  useEffect(() => {
    let live = true;
    meApi
      .tickets({ page, limit: 20 })
      .then((res) => {
        if (!live) return;
        setTickets(res.data);
        setMeta(res.meta);
      })
      .catch((err) => live && setError(err.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [page]);

  const goTo = (p) => {
    setLoading(true);
    setPage(p);
  };

  return (
    <div className="tw:mx-auto tw:max-w-3xl tw:px-5 tw:pt-8 tw:pb-20 tw:md:px-8 tw:md:pt-10">
      <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
        <div>
          <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">Help</h1>
          <p className="tw:mt-1 tw:mb-0 tw:text-text-muted">Your conversations with our support team. Replies also arrive by email.</p>
        </div>
        <Button to="/support/new" state={{ from: "/support" }}>
          <i className="bi bi-plus-lg" aria-hidden="true" /> New request
        </Button>
      </div>

      {error && (
        <Alert tone="error" className="tw:mt-6">
          {error}
        </Alert>
      )}

      <ul className="tw:m-0 tw:mt-8 tw:list-none tw:space-y-3 tw:p-0" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 3 }, (_, i) => <li key={i} className="tw:h-24 tw:animate-pulse tw:rounded-lg tw:bg-surface-alt" aria-hidden="true" />)
        ) : tickets.length === 0 ? (
          <li className="tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-14 tw:text-center">
            <i className="bi bi-chat-square-text tw:text-4xl tw:text-text-subtle" aria-hidden="true" />
            <p className="tw:mt-3 tw:mb-1 tw:text-lg tw:font-semibold">No support requests yet</p>
            <p className="tw:m-0 tw:text-text-muted">
              Questions about a booking, a payment or your account? <Link to="/how-it-works" className="tw:font-semibold tw:text-text tw:underline tw:underline-offset-4">How it works</Link> answers the common ones.
            </p>
          </li>
        ) : (
          tickets.map((t) => {
            const s = TICKET_STATUS[t.status] ?? { label: t.status, tone: "tw:bg-surface-alt tw:text-text" };
            return (
              <li key={t.id}>
                <Link
                  to={`/support/${t.id}`}
                  className="tw:group tw:flex tw:items-center tw:gap-4 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-4 tw:text-text tw:no-underline tw:transition-colors tw:duration-150 tw:hover:border-text tw:md:p-5"
                >
                  <div className="tw:min-w-0 tw:flex-1">
                    <div className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-1">
                      <span className={`tw:rounded-pill tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold ${s.tone}`}>{s.label}</span>
                      <span className="tw:text-sm tw:text-text-muted">
                        #{t.id} · Updated {when(t.updated_at)}
                      </span>
                    </div>
                    <p className="tw:mt-2 tw:mb-0 tw:truncate tw:font-semibold">{t.subject}</p>
                    <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{t.message}</p>
                  </div>
                  <span className="tw:hidden tw:shrink-0 tw:text-sm tw:text-text-muted tw:sm:block">
                    {t.reply_count} repl{t.reply_count === 1 ? "y" : "ies"}
                  </span>
                  <i className="bi bi-chevron-right tw:text-text-muted tw:transition-transform tw:duration-150 tw:group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })
        )}
      </ul>

      {meta && meta.totalPages > 1 && (
        <nav className="tw:mt-10 tw:flex tw:items-center tw:justify-center tw:gap-4" aria-label="Pages">
          <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => goTo(page - 1)}>
            <i className="bi bi-chevron-left" aria-hidden="true" /> Previous
          </Button>
          <span className="tw:text-sm tw:text-text-muted">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= meta.totalPages || loading} onClick={() => goTo(page + 1)}>
            Next <i className="bi bi-chevron-right" aria-hidden="true" />
          </Button>
        </nav>
      )}
    </div>
  );
};

export default MyTickets;
