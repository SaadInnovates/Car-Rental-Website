import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { carsApi, meApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import PageHero from "./PageHero";
import Alert from "./ui/Alert";
import Button from "./ui/Button";

const PERKS = [
  { icon: "bi-tag", title: "You set the price", text: "Choose your daily rate and change it whenever you like." },
  { icon: "bi-person-check", title: "You approve every renter", text: "Each booking starts as a request. You see who's asking and say yes or no." },
  { icon: "bi-calendar2-x", title: "Your car, your calendar", text: "Block the days you need the car, or pause the listing altogether." },
  { icon: "bi-wallet2", title: "Card or cash", text: "Renters pay by card online after you approve, or in cash when they pick up." },
];

const NEEDS = ["A car you're allowed to rent out", "A few clear photos of it", "A verified AutoInnovates account"];

const money = (n) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Simple arithmetic: daily price × days rented a month. No fees or costs assumed. */
function Estimator() {
  const [price, setPrice] = useState(45);
  const [days, setDays] = useState(8);

  useEffect(() => {
    carsApi
      .filters()
      .then((o) => {
        if (o.price?.min && o.price?.max) setPrice(Math.round((Number(o.price.min) + Number(o.price.max)) / 2));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-6 tw:md:p-8">
      <p className="tw:m-0 tw:text-sm tw:text-text-muted">Rough monthly earnings</p>
      <p className="tw:mt-1 tw:mb-0 tw:text-5xl tw:font-extrabold tw:tracking-tight" aria-live="polite">
        {money(price * days)}
      </p>
      <div className="tw:mt-8 tw:space-y-6">
        <label className="tw:block">
          <span className="tw:flex tw:justify-between tw:text-sm tw:font-semibold">
            Price per day <span>{money(price)}</span>
          </span>
          <input type="range" min={10} max={200} step={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="tw:mt-3 tw:w-full tw:accent-inverse" />
        </label>
        <label className="tw:block">
          <span className="tw:flex tw:justify-between tw:text-sm tw:font-semibold">
            Days rented a month <span>{days}</span>
          </span>
          <input type="range" min={1} max={30} step={1} value={days} onChange={(e) => setDays(Number(e.target.value))} className="tw:mt-3 tw:w-full tw:accent-inverse" />
        </label>
      </div>
      <p className="tw:mt-6 tw:mb-0 tw:text-sm tw:text-text-muted">Price × days, before your own costs such as fuel and upkeep. The default price is the middle of what cars on the site charge today.</p>
    </div>
  );
}

const BecomeHost = () => {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const isHost = user && user.role !== "user";

  useEffect(() => {
    document.title = "Become a host · AutoInnovates";
  }, []);

  const start = async () => {
    if (!user) {
      navigate("/login", { state: { from: "/become-host" } });
      return;
    }
    if (isHost) {
      navigate("/host/dashboard");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { user: updated } = await meApi.becomeHost();
      login(updated);
      navigate("/host/add-car");
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const cta = isHost ? "Go to Hosting" : user ? "Start hosting" : "Sign in to start";

  return (
    <main>
      <PageHero
        image="overlook"
        eyebrow="Become a host"
        title="Earn from the days your car sits parked."
        actions={
          <Button size="lg" onClick={start} loading={loading}>
            {cta}
          </Button>
        }
      >
        List your car on AutoInnovates and rent it to people nearby, on your terms.
        {isHost && <span className="tw:mt-2 tw:block tw:text-base tw:text-primary">You're already a host.</span>}
      </PageHero>

      {error && (
        <div className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:pt-8 tw:md:px-8">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <section className="tw:mx-auto tw:grid tw:max-w-6xl tw:gap-12 tw:px-5 tw:py-16 tw:md:grid-cols-2 tw:md:gap-16 tw:md:px-8 tw:md:py-24">
        <div>
          <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">Hosting on your terms</h2>
          <ul className="tw:m-0 tw:mt-8 tw:list-none tw:space-y-7 tw:p-0">
            {PERKS.map((p) => (
              <li key={p.title} className="tw:flex tw:gap-4">
                <span className="tw:flex tw:size-11 tw:shrink-0 tw:items-center tw:justify-center tw:rounded-pill tw:bg-primary-soft tw:text-lg" aria-hidden="true">
                  <i className={`bi ${p.icon}`} />
                </span>
                <span>
                  <span className="tw:block tw:font-bold">{p.title}</span>
                  <span className="tw:block tw:text-text-muted">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <Estimator />
      </section>

      <section className="tw:border-t tw:border-border tw:bg-surface">
        <div className="tw:mx-auto tw:grid tw:max-w-6xl tw:gap-10 tw:px-5 tw:py-16 tw:md:grid-cols-2 tw:md:items-center tw:md:px-8 tw:md:py-24">
          <div>
            <h2 className="tw:m-0 tw:text-3xl tw:font-extrabold tw:tracking-tight tw:md:text-4xl">What you need</h2>
            <ul className="tw:m-0 tw:mt-6 tw:list-none tw:space-y-3 tw:p-0">
              {NEEDS.map((n) => (
                <li key={n} className="tw:flex tw:items-center tw:gap-3 tw:text-lg">
                  <i className="bi bi-check-circle-fill tw:text-success" aria-hidden="true" />
                  {n}
                </li>
              ))}
            </ul>
            <p className="tw:mt-6 tw:mb-0 tw:text-text-muted">Listing takes about five minutes. Your car shows up in search as soon as it's saved.</p>
            <div className="tw:mt-7">
              <Button size="lg" onClick={start} loading={loading}>
                {cta}
              </Button>
            </div>
          </div>
          <img src="/film/keys.webp" alt="A host handing car keys to a renter" loading="lazy" className="tw:aspect-[4/3] tw:w-full tw:rounded-lg tw:object-cover" />
        </div>
      </section>
    </main>
  );
};

export default BecomeHost;
