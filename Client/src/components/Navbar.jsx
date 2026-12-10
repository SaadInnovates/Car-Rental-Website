import { useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../config";
import { AuthContext } from "../context/AuthContext";
import Button from "./ui/Button";

const AUTH_PAGES = /^\/(login|signup|forgot-password|reset-password|verify-email)/;

/** The links every visitor sees; the hosting one depends on the role. */
function mainLinks(user) {
  const hosting =
    user && user.role !== "user" ? { to: "/host/dashboard", label: "Hosting" } : { to: "/become-host", label: "Become a host" };
  return [{ to: "/cars", label: "Browse cars" }, { to: "/how-it-works", label: "How it works" }, hosting];
}

/** Account links for a signed-in user. */
function accountLinks(user) {
  return [
    { to: "/my-bookings", label: "Your trips", icon: "bi-calendar2-week" },
    user.role !== "user" && {
      to: "/host/dashboard",
      label: "Hosting",
      icon: "bi-car-front",
    },
    user.role === "admin" && {
      to: "/admin/dashboard",
      label: "Admin",
      icon: "bi-shield-check",
    },
    { to: "/support", label: "Help", icon: "bi-life-preserver" },
    { to: "/profile", label: "Account", icon: "bi-person" },
  ].filter(Boolean);
}

/** Closes a popup on outside click and on Escape (returning focus to its button). */
function useDismiss(open, setOpen, rootRef, buttonRef, extraRef) {
  useEffect(() => {
    if (!open) return;
    const inside = (el) => rootRef.current?.contains(el) || extraRef?.current?.contains(el);
    const onDown = (e) => !inside(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen, rootRef, buttonRef, extraRef]);
}

const menuItem =
  "tw:flex tw:w-full tw:items-center tw:gap-3 tw:rounded-md tw:border-0 tw:bg-transparent tw:px-3 tw:py-2.5 tw:text-left tw:text-[0.9375rem] tw:font-medium tw:text-text tw:no-underline tw:hover:bg-surface-alt tw:hover:text-text";

function AccountMenu({ user, onSignOut, overFilm }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const menuId = useId();
  useDismiss(open, setOpen, root, button);

  return (
    <div className="tw:relative" ref={root}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account menu for ${user.name}`}
        className={`tw:flex tw:items-center tw:gap-2 tw:rounded-pill tw:border tw:py-1 tw:pr-1 tw:pl-3 tw:transition-colors tw:duration-150 ${
          overFilm
            ? "tw:border-on-inverse/40 tw:bg-inverse/35 tw:text-on-inverse tw:hover:bg-inverse/55"
            : "tw:border-border-strong tw:bg-surface tw:text-text tw:hover:border-text"
        }`}
      >
        <i className="bi bi-list tw:text-lg" aria-hidden="true" />
        <img
          src={imageOr(user.profile_image, DEFAULT_AVATAR)}
          onError={fallbackImage(DEFAULT_AVATAR)}
          alt=""
          className="tw:size-8 tw:rounded-pill tw:bg-surface-alt tw:object-cover"
        />
      </button>
      {open && (
        <div
          id={menuId}
          className="tw:absolute tw:top-full tw:right-0 tw:z-(--tw-z-dropdown) tw:mt-2 tw:w-64 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-2 tw:shadow-lg"
        >
          <div className="tw:px-3 tw:pt-2 tw:pb-3">
            <p className="tw:m-0 tw:truncate tw:font-semibold">{user.name}</p>
            <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{user.email}</p>
          </div>
          <div className="tw:border-t tw:border-border tw:pt-2">
            {accountLinks(user).map((l) => (
              <Link key={l.to} to={l.to} className={menuItem} onClick={() => setOpen(false)}>
                <i className={`bi ${l.icon} tw:text-text-muted`} aria-hidden="true" />
                {l.label}
              </Link>
            ))}
          </div>
          <div className="tw:mt-2 tw:border-t tw:border-border tw:pt-2">
            <button type="button" className={menuItem} onClick={onSignOut}>
              <i className="bi bi-box-arrow-right tw:text-text-muted" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Phones: one button opening a full-width panel with every link. */
function MobileMenu({ user, onSignOut, overFilm }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const panelId = useId();
  const panel = useRef(null);
  useDismiss(open, setOpen, root, button, panel);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => setOpen(false);
  const links = [...mainLinks(user), ...(user ? accountLinks(user).filter((a) => !mainLinks(user).some((m) => m.to === a.to)) : [])];

  return (
    <div ref={root}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close menu" : "Open menu"}
        className={`tw:flex tw:size-11 tw:items-center tw:justify-center tw:rounded-pill tw:border tw:text-xl tw:transition-colors tw:duration-150 ${
          overFilm && !open
            ? "tw:border-on-inverse/40 tw:bg-inverse/35 tw:text-on-inverse"
            : "tw:border-border-strong tw:bg-surface tw:text-text"
        }`}
      >
        <i className={`bi ${open ? "bi-x-lg" : "bi-list"}`} aria-hidden="true" />
      </button>
      {open &&
        // Portalled: the header's backdrop blur would otherwise trap this fixed panel inside the header box.
        createPortal(
          <div
            id={panelId}
            ref={panel}
            className="tw:fixed tw:inset-x-0 tw:top-16 tw:bottom-0 tw:z-(--tw-z-dropdown) tw:overflow-y-auto tw:bg-bg tw:px-5 tw:pt-4 tw:pb-10"
          >
            {user && (
              <div className="tw:mb-4 tw:flex tw:items-center tw:gap-3 tw:border-b tw:border-border tw:pb-4">
                <img
                  src={imageOr(user.profile_image, DEFAULT_AVATAR)}
                  onError={fallbackImage(DEFAULT_AVATAR)}
                  alt=""
                  className="tw:size-11 tw:rounded-pill tw:object-cover"
                />
                <div className="tw:min-w-0">
                  <p className="tw:m-0 tw:truncate tw:font-semibold">{user.name}</p>
                  <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{user.email}</p>
                </div>
              </div>
            )}
            <nav aria-label="Menu">
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={close}
                  className="tw:block tw:border-b tw:border-border tw:py-4 tw:text-lg tw:font-semibold tw:text-text tw:no-underline"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="tw:mt-8 tw:space-y-3">
              {user ? (
                <Button variant="secondary" size="lg" block onClick={onSignOut}>
                  Sign out
                </Button>
              ) : (
                <>
                  <Button to="/signup" size="lg" block onClick={close}>
                    Sign up
                  </Button>
                  <Button to="/login" variant="secondary" size="lg" block onClick={close}>
                    Sign in
                  </Button>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const isHome = location.pathname === "/";
  const [overFilm, setOverFilm] = useState(false);

  // On the home page the film owns the first screens; HomeFilm toggles body.film-live while it's on screen.
  useEffect(() => {
    if (!isHome) return;
    const read = () => setOverFilm(document.body.classList.contains("film-live"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, [isHome]);
  const film = isHome && overFilm;

  const signOut = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `tw:rounded-pill tw:px-3.5 tw:py-2 tw:text-[0.9375rem] tw:font-semibold tw:no-underline tw:transition-colors tw:duration-150 ${
      film
        ? "tw:text-on-inverse tw:hover:bg-on-inverse/10 tw:hover:text-on-inverse"
        : `tw:text-text tw:hover:bg-surface-alt tw:hover:text-text ${isActive ? "tw:bg-surface-alt" : ""}`
    }`;

  return (
    <header
      className={`tw:top-0 tw:z-(--tw-z-nav) tw:h-16 tw:border-b tw:transition-colors tw:duration-200 ${
        isHome ? "tw:fixed tw:inset-x-0" : "tw:sticky"
      } ${film ? "tw:border-transparent tw:bg-linear-to-b tw:bg-origin-border tw:from-inverse/70 tw:to-transparent" : "tw:border-border tw:bg-bg/90 tw:backdrop-blur-md"}`}
    >
      <a
        href="#main"
        className="tw:sr-only tw:focus:not-sr-only tw:focus:absolute tw:focus:top-3 tw:focus:left-3 tw:focus:z-(--tw-z-toast) tw:focus:rounded-pill tw:focus:bg-surface tw:focus:px-4 tw:focus:py-2 tw:focus:text-text tw:focus:shadow-md"
      >
        Skip to content
      </a>
      <div className="tw:mx-auto tw:flex tw:h-full tw:max-w-7xl tw:items-center tw:justify-between tw:gap-4 tw:px-5 tw:md:px-8">
        <Link
          to="/"
          className={`tw:text-xl tw:font-extrabold tw:tracking-tight tw:no-underline ${film ? "tw:text-on-inverse tw:hover:text-on-inverse" : "tw:text-text tw:hover:text-text"}`}
        >
          AUTOINNOVATES
        </Link>

        <nav aria-label="Main" className="tw:hidden tw:items-center tw:gap-1 tw:md:flex">
          {mainLinks(user).map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="tw:hidden tw:items-center tw:gap-2 tw:md:flex">
          {user ? (
            <AccountMenu user={user} onSignOut={signOut} overFilm={film} />
          ) : (
            <>
              <Link
                to="/login"
                state={AUTH_PAGES.test(location.pathname) ? location.state : { from: location.pathname }}
                className={linkClass({ isActive: false })}
              >
                Sign in
              </Link>
              <Button to="/signup" size="sm">
                Sign up
              </Button>
            </>
          )}
        </div>

        <div className="tw:md:hidden">
          <MobileMenu key={location.pathname} user={user} onSignOut={signOut} overFilm={film} />
        </div>
      </div>
    </header>
  );
};

export default Navbar;
