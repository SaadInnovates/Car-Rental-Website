import { useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { adminApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import BookingsTab from "./admin/BookingsTab";
import CarsTab from "./admin/CarsTab";
import Overview from "./admin/Overview";
import TicketsTab from "./admin/TicketsTab";
import UsersTab from "./admin/UsersTab";
import Alert from "./ui/Alert";

const TABS = [
  { key: "overview", label: "Overview", icon: "bi-grid" },
  { key: "users", label: "People", icon: "bi-people" },
  { key: "cars", label: "Cars", icon: "bi-car-front" },
  { key: "bookings", label: "Bookings", icon: "bi-calendar2-week" },
  { key: "tickets", label: "Support", icon: "bi-chat-square-text" },
];
const LEGACY = { dashboard: "overview" }; // older links passed { activeTab } in router state

/** /admin/dashboard?tab=… */
const AdminDashboard = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const fromState = location.state?.activeTab;
  const asked = params.get("tab") || LEGACY[fromState] || fromState || "overview";
  const tab = TABS.some((t) => t.key === asked) ? asked : "overview";

  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStats = useCallback(() => {
    adminApi
      .stats()
      .then(setStats)
      .catch((err) => setStatsError(err.message));
  }, []);

  useEffect(() => {
    document.title = "Admin · AutoInnovates";
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const go = (key) => setParams(key === "overview" ? {} : { tab: key });
  const notify = (text) => {
    setNotice(text);
    loadStats(); // totals moved
  };
  const openTickets = stats?.tickets?.open ?? 0;

  return (
    <div className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:pt-8 tw:pb-20 tw:md:px-8 tw:md:pt-10">
      <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">Admin</h1>

      <nav
        aria-label="Admin sections"
        className="tw:-mx-5 tw:mt-5 tw:flex tw:gap-1 tw:overflow-x-auto tw:border-b tw:border-border tw:px-5 tw:[scrollbar-width:none] tw:md:mx-0 tw:md:px-0"
      >
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => go(t.key)}
              aria-current={active ? "page" : undefined}
              className={`tw:-mb-px tw:flex tw:shrink-0 tw:items-center tw:gap-2 tw:border-0 tw:border-b-2 tw:bg-transparent tw:px-3 tw:py-3 tw:text-[0.9375rem] tw:font-semibold tw:transition-colors tw:duration-150 ${
                active ? "tw:border-text tw:text-text" : "tw:border-transparent tw:text-text-muted tw:hover:text-text"
              }`}
            >
              <i className={`bi ${t.icon}`} aria-hidden="true" />
              {t.label}
              {t.key === "tickets" && openTickets > 0 && (
                <span className="tw:rounded-pill tw:bg-primary tw:px-1.5 tw:text-xs tw:font-bold tw:text-on-primary" aria-label={`${openTickets} waiting`}>
                  {openTickets}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div role="status" aria-live="polite">
        {notice && (
          <Alert tone="success" className="tw:mt-6">
            {notice}
          </Alert>
        )}
      </div>

      <div className="tw:mt-6">
        {tab === "overview" &&
          (stats ? <Overview stats={stats} go={go} /> : statsError ? <Alert tone="error">{statsError}</Alert> : <div className="tw:h-64 tw:animate-pulse tw:rounded-lg tw:bg-surface-alt" />)}
        {tab === "users" && <UsersTab me={user} notify={notify} />}
        {tab === "cars" && <CarsTab notify={notify} />}
        {tab === "bookings" && <BookingsTab notify={notify} />}
        {tab === "tickets" && <TicketsTab counts={stats?.tickets} />}
      </div>
    </div>
  );
};

export default AdminDashboard;
