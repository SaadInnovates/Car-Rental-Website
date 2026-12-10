import { useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { supportApi } from "../api";
import Button from "./ui/Button";
import Field from "./ui/Field";

/** Used as a page (/support/new) and as a modal from a car page (onClose given). */
const SupportTicket = ({ onClose, carId }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || "/"; // where to go back to after submit or close
  const isModal = Boolean(onClose);

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);

  const handleClose = () => (onClose ? onClose() : navigate(returnTo));
  const closeRef = useRef(handleClose);
  closeRef.current = handleClose;

  // Modal: focus the first field, close on Escape, keep the page behind from scrolling.
  useEffect(() => {
    if (!isModal) return;
    const opener = document.activeElement;
    dialog.current?.querySelector("input, textarea, button")?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [isModal]);

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setLoading(true);
    setError("");
    try {
      const fullMessage = carId ? `${message}\n\n(Sent from the page of car #${carId})` : message;
      await supportApi.create({ subject, message: fullMessage });
      setSuccess(true);
      setTimeout(() => closeRef.current(), 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div
      ref={dialog}
      role={isModal ? "dialog" : undefined}
      aria-modal={isModal || undefined}
      aria-labelledby="support-title"
      className="tw:relative tw:w-full tw:max-w-lg tw:rounded-lg tw:bg-surface tw:p-6 tw:shadow-lg tw:md:p-8"
    >
      <div className="tw:mb-1 tw:flex tw:items-start tw:justify-between tw:gap-4">
        <h2 id="support-title" className="tw:m-0 tw:text-xl tw:font-bold">
          Contact support
        </h2>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="tw:-mt-1 tw:-mr-2 tw:flex tw:size-9 tw:items-center tw:justify-center tw:rounded-pill tw:border-0 tw:bg-transparent tw:text-text tw:hover:bg-surface-alt"
        >
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      </div>

      {success ? (
        <div className="tw:py-6 tw:text-center" role="status">
          <span className="tw:mx-auto tw:mb-4 tw:flex tw:size-12 tw:items-center tw:justify-center tw:rounded-pill tw:bg-success-soft tw:text-2xl tw:text-success">
            <i className="bi bi-check-lg" aria-hidden="true" />
          </span>
          <p className="tw:m-0 tw:text-lg tw:font-semibold">Message sent</p>
          <p className="tw:mt-1 tw:mb-0 tw:text-text-muted">We'll reply by email. You can follow it under Support.</p>
        </div>
      ) : (
        <form onSubmit={submitTicket} className="tw:space-y-4">
          <p className="tw:mb-5 tw:text-text-muted">
            {carId ? "Tell us what's wrong with this listing. We'll look into it." : "Tell us what you need help with."}
          </p>
          <Field
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g. Photos don't match the car"
            required
            minLength={3}
            maxLength={200}
          />
          <Field
            as="textarea"
            label="Message"
            hint="At least 10 characters."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            required
            minLength={10}
            maxLength={5000}
          />
          {error && (
            <p role="alert" className="tw:m-0 tw:rounded-md tw:bg-danger-soft tw:px-3.5 tw:py-2.5 tw:text-sm tw:text-danger">
              {error}
            </p>
          )}
          <div className="tw:flex tw:justify-end tw:gap-2 tw:pt-2">
            <Button variant="ghost" onClick={handleClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {user ? "Send message" : "Sign in to send"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );

  if (!isModal) {
    return <div className="tw:flex tw:justify-center tw:px-5 tw:py-12">{card}</div>;
  }
  return (
    <div className="tw:fixed tw:inset-0 tw:z-(--tw-z-modal) tw:flex tw:items-end tw:justify-center tw:p-0 tw:sm:items-center tw:sm:p-5">
      <div className="tw:absolute tw:inset-0 tw:bg-inverse/50" onClick={handleClose} aria-hidden="true" />
      <div className="tw:relative tw:flex tw:w-full tw:justify-center tw:max-sm:[&>div]:rounded-b-none">{card}</div>
    </div>
  );
};

export default SupportTicket;
