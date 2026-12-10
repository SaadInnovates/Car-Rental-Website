import { useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authApi, meApi } from "../api";
import { DEFAULT_AVATAR, fallbackImage, imageOr, MAX_PHOTO_MB } from "../config";
import { AuthContext } from "../context/AuthContext";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Sheet from "./ui/Sheet";
import { textLink } from "./ui/styles";

const since = (d) => (d ? new Date(d).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null);

/** A titled block of the settings page. */
function Section({ title, description, children }) {
  return (
    <section className="tw:grid tw:gap-x-10 tw:gap-y-4 tw:border-t tw:border-border tw:py-8 tw:md:grid-cols-[14rem_1fr]">
      <div>
        <h2 className="tw:m-0 tw:text-lg tw:font-bold">{title}</h2>
        {description && <p className="tw:mt-1 tw:mb-0 tw:text-sm tw:text-text-muted">{description}</p>}
      </div>
      <div className="tw:min-w-0">{children}</div>
    </section>
  );
}

function Shortcut({ to, icon, title, text }) {
  return (
    <Link
      to={to}
      className="tw:group tw:flex tw:items-center tw:gap-4 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-4 tw:text-text tw:no-underline tw:transition-colors tw:duration-150 tw:hover:border-text"
    >
      <span className="tw:flex tw:size-11 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-pill tw:bg-surface-alt tw:text-xl" aria-hidden="true">
        <i className={`bi ${icon}`} />
      </span>
      <span className="tw:min-w-0 tw:flex-1">
        <span className="tw:block tw:font-semibold">{title}</span>
        <span className="tw:block tw:text-sm tw:text-text-muted">{text}</span>
      </span>
      <i className="bi bi-chevron-right tw:text-text-muted tw:transition-transform tw:duration-150 tw:group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

function DeleteAccount({ onClose }) {
  const navigate = useNavigate();
  const { logout } = useContext(AuthContext);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null); // { message, field }
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await meApi.remove(password);
      await logout();
      navigate("/", { replace: true });
    } catch (err) {
      setError({ message: err.message, field: err.code === "INVALID_PASSWORD" });
      setBusy(false);
    }
  };

  return (
    <Sheet
      title="Delete your account"
      onClose={onClose}
      footer={
        <div className="tw:flex tw:items-center tw:justify-end tw:gap-3">
          <Button variant="ghost" onClick={onClose}>
            Keep my account
          </Button>
          <Button variant="danger" type="submit" form="delete-account" loading={busy} disabled={!password}>
            Delete account
          </Button>
        </div>
      }
    >
      <form id="delete-account" onSubmit={submit} className="tw:space-y-5">
        <p className="tw:m-0 tw:text-[0.9375rem]">
          This signs you out for good, erases your profile and removes your listed cars and open requests. Past trips, payments and
          reviews stay on record as &ldquo;Deleted user&rdquo;. You can't undo it.
        </p>
        {error && !error.field && <Alert tone="error">{error.message}</Alert>}
        <Field
          label="Enter your password to confirm"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          error={error?.field ? error.message : undefined}
        />
      </form>
    </Sheet>
  );
}

const UserProfile = () => {
  const { user, updateUser } = useContext(AuthContext);
  const fileInput = useRef(null);

  const [form, setForm] = useState({ name: user?.name ?? "", phone: user?.phone ?? "" });
  const [saving, setSaving] = useState(false);
  const [saveNote, setSaveNote] = useState(null); // { tone, text }
  const [fieldError, setFieldError] = useState({});
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState(null);
  const [resetState, setResetState] = useState("idle"); // idle | sending | sent | error
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    document.title = "Your account · AutoInnovates";
  }, []);

  if (!user) return null;

  const hasPhoto = Boolean(user.profile_image);
  const dirty = form.name.trim() !== (user.name ?? "") || form.phone.trim() !== (user.phone ?? "");

  const changePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setPhotoNote({ tone: "error", text: `Photos must be ${MAX_PHOTO_MB} MB or smaller.` });
      return;
    }
    setPhotoBusy(true);
    setPhotoNote(null);
    try {
      updateUser(await meApi.setAvatar(file));
    } catch (err) {
      setPhotoNote({ tone: "error", text: err.message });
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    setPhotoNote(null);
    try {
      updateUser(await meApi.removeAvatar());
    } catch (err) {
      setPhotoNote({ tone: "error", text: err.message });
    } finally {
      setPhotoBusy(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveNote(null);
    setFieldError({});
    try {
      const updated = await meApi.update({ name: form.name.trim(), phone: form.phone.trim() });
      updateUser(updated);
      setForm({ name: updated.name ?? "", phone: updated.phone ?? "" });
      setSaveNote({ tone: "success", text: "Saved." });
    } catch (err) {
      const detail = Array.isArray(err.details) ? err.details[0] : null;
      const field = detail?.field?.split(".").pop();
      if (field === "name" || field === "phone") setFieldError({ [field]: detail.message });
      else setSaveNote({ tone: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const sendReset = async () => {
    setResetState("sending");
    try {
      await authApi.forgotPassword(user.email);
      setResetState("sent");
    } catch {
      setResetState("error");
    }
  };

  return (
    <div className="tw:mx-auto tw:max-w-4xl tw:px-5 tw:pt-8 tw:pb-20 tw:md:px-8 tw:md:pt-10">
      <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">Your account</h1>

      <div className="tw:mt-6 tw:mb-8 tw:flex tw:items-center tw:gap-5">
        <img
          src={imageOr(user.profile_image, DEFAULT_AVATAR)}
          onError={fallbackImage(DEFAULT_AVATAR)}
          alt=""
          className={`tw:size-20 tw:shrink-0 tw:rounded-pill tw:bg-surface-alt tw:object-cover tw:md:size-24 ${photoBusy ? "tw:opacity-50" : ""}`}
        />
        <div className="tw:min-w-0">
          <p className="tw:m-0 tw:truncate tw:text-xl tw:font-bold">{user.name}</p>
          <p className="tw:m-0 tw:text-sm tw:text-text-muted">
            {user.role === "host" ? "Host" : user.role === "admin" ? "Admin" : "Renter"}
            {since(user.created_at) && ` · Member since ${since(user.created_at)}`}
          </p>
          <div className="tw:mt-3 tw:flex tw:flex-wrap tw:items-center tw:gap-x-4 tw:gap-y-2">
            <Button size="sm" variant="secondary" loading={photoBusy} onClick={() => fileInput.current?.click()}>
              {hasPhoto ? "Change photo" : "Add a photo"}
            </Button>
            {hasPhoto && (
              <button
                type="button"
                onClick={removePhoto}
                disabled={photoBusy}
                className={`${textLink} tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:disabled:opacity-50`}
              >
                Remove
              </button>
            )}
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={changePhoto}
              className="tw:hidden"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
      {photoNote && (
        <Alert tone={photoNote.tone} className="tw:-mt-3 tw:mb-8">
          {photoNote.text}
        </Alert>
      )}

      <Section title="Personal info" description="Hosts see your name and email when you request one of their cars.">
        <form onSubmit={save} className="tw:max-w-md tw:space-y-5">
          <Field
            label="Full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            autoComplete="name"
            required
            minLength={2}
            maxLength={100}
            error={fieldError.name}
          />
          <Field
            label="Phone (optional)"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            autoComplete="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="+92 300 1234567"
            error={fieldError.phone}
          />
          <Field label="Email" value={user.email} readOnly disabled hint="Your sign-in email can't be changed." />
          <div className="tw:flex tw:items-center tw:gap-4">
            <Button type="submit" loading={saving} disabled={!dirty}>
              Save changes
            </Button>
            {saveNote && !dirty && saveNote.tone === "success" && (
              <span role="status" className="tw:flex tw:items-center tw:gap-1.5 tw:text-sm tw:font-semibold tw:text-success">
                <i className="bi bi-check-circle-fill" aria-hidden="true" /> {saveNote.text}
              </span>
            )}
          </div>
          {saveNote?.tone === "error" && <Alert tone="error">{saveNote.text}</Alert>}
        </form>
      </Section>

      <Section title="Password" description="We'll email you a link to choose a new password.">
        {resetState === "sent" ? (
          <Alert tone="success">
            Check <strong>{user.email}</strong> for the link. It works for 1 hour.
          </Alert>
        ) : (
          <div className="tw:space-y-3">
            <Button variant="secondary" loading={resetState === "sending"} onClick={sendReset}>
              Email me a reset link
            </Button>
            {resetState === "error" && <Alert tone="error">Couldn't send the email. Try again in a minute.</Alert>}
          </div>
        )}
      </Section>

      <Section title="Shortcuts">
        <div className="tw:grid tw:gap-3 tw:sm:grid-cols-2">
          <Shortcut to="/my-bookings" icon="bi-calendar2-week" title="Your trips" text="Requests, upcoming and past" />
          <Shortcut to="/support" icon="bi-life-preserver" title="Help" text="Your support tickets" />
          {user.role === "host" && <Shortcut to="/host/dashboard" icon="bi-car-front" title="Hosting" text="Your cars and requests" />}
          {user.role === "user" && <Shortcut to="/become-host" icon="bi-car-front" title="Become a host" text="Earn from your car" />}
          {user.role === "admin" && <Shortcut to="/admin/dashboard" icon="bi-shield-check" title="Admin" text="Users, cars and tickets" />}
        </div>
      </Section>

      <Section title="Delete account" description="If you have a confirmed trip coming up, as renter or host, cancel it first.">
        <Button variant="secondary" onClick={() => setDeleting(true)} className="tw:text-danger! tw:hover:border-danger!">
          Delete my account
        </Button>
      </Section>

      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </div>
  );
};

export default UserProfile;
