import { useCallback, useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supportApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import { TICKET_STATUS } from "../utils/tickets";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";

const stamp = (d) =>
  new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** One message in the conversation. Messages from the viewer's side sit on the right. */
function Message({ author, at, text, mine, staff }) {
  return (
    <li className={`tw:flex tw:flex-col ${mine ? "tw:items-end" : "tw:items-start"}`}>
      <div
        className={`tw:max-w-[85%] tw:rounded-lg tw:px-4 tw:py-3 tw:md:max-w-[75%] ${
          mine ? "tw:rounded-br-sm tw:bg-inverse tw:text-on-inverse" : "tw:rounded-bl-sm tw:border tw:border-border tw:bg-surface"
        }`}
      >
        <p className="tw:m-0 tw:whitespace-pre-wrap tw:break-words">{text}</p>
      </div>
      <p className="tw:mt-1 tw:mb-0 tw:px-1 tw:text-xs tw:text-text-muted">
        {staff && <i className="bi bi-patch-check-fill tw:mr-1" aria-hidden="true" />}
        {author} · {stamp(at)}
      </p>
    </li>
  );
}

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
  const [closing, setClosing] = useState(false);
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

  useEffect(() => {
    if (ticket) document.title = `${ticket.subject} · Help · AutoInnovates`;
  }, [ticket]);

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
    setClosing(true);
    setError("");
    try {
      await supportApi.close(ticketId);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setClosing(false);
    }
  };

  const back = isAdmin ? { to: "/admin/dashboard?tab=tickets", label: "Support requests" } : { to: "/support", label: "Help" };
  const wrap = "tw:mx-auto tw:max-w-3xl tw:px-5 tw:pt-6 tw:pb-20 tw:md:px-8 tw:md:pt-8";
  const backLink = (
    <Link to={back.to} state={back.state} className="tw:inline-flex tw:items-center tw:gap-1.5 tw:text-sm tw:font-semibold tw:text-text tw:no-underline tw:hover:underline">
      <i className="bi bi-arrow-left" aria-hidden="true" /> {back.label}
    </Link>
  );

  if (loading) {
    return (
      <div className={wrap} aria-busy="true">
        <div className="tw:h-8 tw:w-2/3 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
        <div className="tw:mt-8 tw:h-24 tw:w-3/4 tw:animate-pulse tw:rounded-lg tw:bg-surface-alt" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className={wrap}>
        {backLink}
        <h1 className="tw:mt-4 tw:mb-0 tw:text-2xl tw:font-extrabold">We couldn't open this request</h1>
        <p className="tw:mt-2 tw:text-text-muted">{error || "It may have been removed, or it belongs to another account."}</p>
      </div>
    );
  }

  const status = TICKET_STATUS[ticket.status] ?? { label: ticket.status, tone: "tw:bg-surface-alt tw:text-text" };
  const closed = ticket.status === "closed";
  // The owner writes on the right; for an admin, staff replies are "mine".
  const ownerName = isAdmin ? ticket.user_name || "Customer" : "You";

  return (
    <div className={wrap}>
      {backLink}
      <div className="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-x-3 tw:gap-y-2">
        <span className={`tw:rounded-pill tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold ${status.tone}`}>{status.label}</span>
        <span className="tw:text-sm tw:text-text-muted">Request #{ticket.id}</span>
      </div>
      <h1 className="tw:mt-2 tw:mb-0 tw:text-2xl tw:font-extrabold tw:tracking-tight tw:break-words tw:md:text-[1.75rem]">{ticket.subject}</h1>
      {isAdmin && (
        <p className="tw:mt-1 tw:mb-0 tw:text-sm tw:text-text-muted">
          From {ticket.user_name} · <a href={`mailto:${ticket.user_email}`} className="tw:text-text">{ticket.user_email}</a>
        </p>
      )}

      <ol className="tw:m-0 tw:mt-8 tw:list-none tw:space-y-5 tw:p-0" aria-label="Conversation">
        <Message author={ownerName} at={ticket.created_at} text={ticket.message} mine={!isAdmin} />
        {ticket.replies.map((r) => (
          <Message
            key={r.id}
            author={r.is_staff ? (isAdmin ? r.author_name || "Support" : "AutoInnovates support") : isAdmin ? r.author_name || ownerName : "You"}
            at={r.created_at}
            text={r.message}
            mine={isAdmin ? r.is_staff : !r.is_staff}
            staff={r.is_staff}
          />
        ))}
      </ol>

      {!isAdmin && ticket.status === "open" && (
        <p className="tw:mt-6 tw:mb-0 tw:text-center tw:text-sm tw:text-text-muted">We'll email you when support replies.</p>
      )}

      {error && (
        <Alert tone="error" className="tw:mt-6">
          {error}
        </Alert>
      )}

      <form onSubmit={send} className="tw:mt-8 tw:space-y-3 tw:border-t tw:border-border tw:pt-6">
        <Field
          as="textarea"
          label={closed ? "Need more help? Write back to reopen this request." : isAdmin ? "Reply to the customer" : "Add a message"}
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={4}
          maxLength={5000}
          required
        />
        <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3">
          {!closed ? (
            <button
              type="button"
              onClick={close}
              disabled={closing}
              className="tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:font-semibold tw:text-text tw:underline tw:underline-offset-4 tw:disabled:opacity-50"
            >
              {isAdmin ? "Close request" : "My problem is solved"}
            </button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={sending} disabled={!reply.trim()}>
            {closed ? "Send and reopen" : "Send"}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TicketThread;
