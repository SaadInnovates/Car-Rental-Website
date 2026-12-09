import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { meApi } from "../api";
import "../styles/MyTickets.css";

const STATUS_LABEL = { open: "Waiting for support", in_progress: "Support replied", closed: "Closed" };

const MyTickets = () => {
  const [tickets, setTickets] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const goTo = (p) => {
    setLoading(true);
    setPage(p);
  };

  useEffect(() => {
    meApi
      .tickets({ page, limit: 20 })
      .then((res) => {
        setTickets(res.data);
        setMeta(res.meta);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="my-tickets-container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>My Support Tickets</h2>
        <Link to="/support/new" state={{ from: "/support" }} className="btn btn-primary">
          New ticket
        </Link>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading ? (
        <p>Loading tickets...</p>
      ) : tickets.length === 0 ? (
        <p>You haven't contacted support yet.</p>
      ) : (
        tickets.map((t) => (
          <Link key={t.id} to={`/support/${t.id}`} className="ticket-card d-block text-reset text-decoration-none">
            <h4>{t.subject}</h4>
            <p className="text-truncate">{t.message}</p>
            <p>
              <strong>Status:</strong> {STATUS_LABEL[t.status] ?? t.status} · {t.reply_count} repl
              {t.reply_count === 1 ? "y" : "ies"} · updated {new Date(t.updated_at).toLocaleDateString()}
            </p>
          </Link>
        ))
      )}

      {meta && meta.totalPages > 1 && (
        <div className="d-flex gap-2 justify-content-center">
          <button className="btn btn-outline-secondary" disabled={page <= 1} onClick={() => goTo(page - 1)}>
            Previous
          </button>
          <button className="btn btn-outline-secondary" disabled={page >= meta.totalPages} onClick={() => goTo(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default MyTickets;
