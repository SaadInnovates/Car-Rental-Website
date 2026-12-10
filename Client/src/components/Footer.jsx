import { useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const SOCIAL = [
  { href: "https://www.facebook.com/share/1BrDqTQadH/", icon: "bi-facebook", label: "AutoInnovates on Facebook" },
  { href: "https://www.instagram.com/m_saad_.zubair?igsh=MTR4bWp1ejhweGY1cg==", icon: "bi-instagram", label: "AutoInnovates on Instagram" },
  { href: "https://www.linkedin.com/in/muhammad-saad-zubair-023a90292", icon: "bi-linkedin", label: "AutoInnovates on LinkedIn" },
];

const link = "tw:text-on-inverse/75 tw:no-underline tw:transition-colors tw:duration-150 tw:hover:text-on-inverse";

const Footer = () => {
  const { user } = useContext(AuthContext);
  const isHost = user && user.role !== "user";

  const columns = [
    {
      title: "Rent",
      links: [
        { to: "/cars", label: "Browse cars" },
        { to: "/how-it-works", label: "How it works" },
        user && { to: "/my-bookings", label: "Your trips" },
      ],
    },
    {
      title: "Host",
      links: [isHost ? { to: "/host/dashboard", label: "Hosting" } : { to: "/become-host", label: "Become a host" }, isHost && { to: "/host/add-car", label: "List a car" }],
    },
    {
      title: "Company",
      links: [{ to: "/about", label: "About" }, { to: user ? "/support" : "/how-it-works", label: "Help" }],
    },
  ];

  return (
    <footer className="tw:bg-inverse tw:text-on-inverse">
      <div className="tw:mx-auto tw:max-w-7xl tw:px-5 tw:pt-14 tw:pb-8 tw:md:px-8">
        <div className="tw:grid tw:gap-10 tw:md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <Link to="/" className="tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-on-inverse tw:no-underline tw:hover:text-on-inverse">
              AUTOINNOVATES
            </Link>
            <p className="tw:mt-3 tw:mb-0 tw:max-w-xs tw:text-on-inverse/75">Rent cars from people near you, or earn from your own.</p>
            <ul className="tw:m-0 tw:mt-5 tw:flex tw:list-none tw:gap-2 tw:p-0">
              {SOCIAL.map((s) => (
                <li key={s.icon}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="tw:flex tw:size-10 tw:items-center tw:justify-center tw:rounded-pill tw:border tw:border-on-inverse/20 tw:text-on-inverse/85 tw:transition-colors tw:duration-150 tw:hover:border-on-inverse tw:hover:text-on-inverse"
                  >
                    <i className={`bi ${s.icon}`} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="tw:m-0 tw:text-sm tw:font-bold tw:tracking-wide tw:text-on-inverse">{c.title}</h2>
              <ul className="tw:m-0 tw:mt-4 tw:list-none tw:space-y-3 tw:p-0">
                {c.links.filter(Boolean).map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className={link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="tw:mt-12 tw:border-t tw:border-on-inverse/15 tw:pt-6 tw:text-sm tw:text-on-inverse/70">
          © {new Date().getFullYear()} AutoInnovates. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
