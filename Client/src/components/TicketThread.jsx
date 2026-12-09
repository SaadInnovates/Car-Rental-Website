import { useCallback, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supportApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import "../styles/AdminReplyPage.css";

/**
 * One support conversation. The ticket owner and admins both use this page
 * (/support/:ticketId and /admin/tickets/:ticketId); the server decides who may see it.
 */
const TicketThread = () => {
  const { ticketId } = useParams();
  const { user } = useContext(AuthContext);
  const isAdmin = user?.role === "admin";

  const [ticket, setTicket] = useState(null);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setTicket(await supportApi.get(ticketId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    setError("");
    try {
      await supportApi.reply(ticketId, reply.trim());
      setReply("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const close = async () => {
    try {
      await supportApi.close(ticketId);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="admin-reply-page">Loading ticket...</div>;
  if (!ticket) return <div className="admin-reply-page">{error || "Ticket not found."}</div>;

  return (
    <div className="admin-reply-page">
      <div className="reply-card">
        <Link to={isAdmin ? "/admin/dashboard" : "/support"}>← Back</Link>
        <h2>
          #{ticket.id}: {ticket.subject}
        </h2>
        <p className="text-muted">
          {isAdmin && (
            <>
              From {ticket.user_name} &lt;{ticket.user_email}&gt; ·{" "}
            </>
          )}
          Status: {ticket.status.replace("_", " ")}
        </p>

        <div className="ticket-info">
          <div className="ticket-message" style={{ whiteSpace: "pre-wrap" }}>
            {ticket.message}
          </div>
        </div>

        {ticket.replies.map((r) => (
          <div key={r.id} className={`ticket-message ${r.is_staff ? "border-start border-primary border-3" : ""}`}>
            <strong>{r.is_staff ? "Support" : r.author_name || "User"}</strong>{" "}
            <small className="text-muted">{new Date(r.created_at).toLocaleString()}</small>
            <div style={{ whiteSpace: "pre-wrap" }}>{r.message}</div>
          </div>
        ))}

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={send}>
          <textarea
            placeholder={isAdmin ? "Write your reply to the customer..." : "Add a message..."}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={5}
            maxLength={5000}
            required
          />
          <button className="send-btn" type="submit" disabled={sending || !reply.trim()}>
            {sending ? "Sending..." : ticket.status === "closed" ? "Reply and reopen" : "Send reply"}
          </button>
        </form>
        {ticket.status !== "closed" && (
          <button className="btn btn-link mt-2" onClick={close}>
            Mark as resolved
          </button>
        )}
      </div>
    </div>
  );
};

export default TicketThread;
