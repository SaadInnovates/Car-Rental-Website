import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FaStar } from "react-icons/fa";
import { carsApi, configApi } from "../api";
import { activeFeatures } from "../utils/car";

import Bookings from "./Bookings";
import CarGallery from "./CarGallery";
import HostProfile from "./HostProfile";
import ReviewsSection from "./ReviewsSection";
import CarFeatures from "./CarFeatures";
import SupportTicket from "./SupportTicket";
import Button from "./ui/Button";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });

function Section({ id, title, children }) {
  return (
    <section id={id} className="tw:scroll-mt-24 tw:border-t tw:border-border tw:py-8">
      {title && <h2 className="tw:mb-5 tw:text-xl tw:font-bold">{title}</h2>}
      {children}
    </section>
  );
}

function Highlight({ icon, title, children }) {
  return (
    <li className="tw:flex tw:gap-4">
      <i className={`bi ${icon} tw:mt-0.5 tw:text-xl tw:text-text`} aria-hidden="true" />
      <div>
        <p className="tw:m-0 tw:font-semibold">{title}</p>
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">{children}</p>
      </div>
    </li>
  );
}

function Skeleton() {
  const block = "tw:animate-pulse tw:rounded-md tw:bg-surface-alt";
  return (
    <div className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:py-6 tw:md:px-8" aria-busy="true" aria-label="Loading car">
      <div className={`${block} tw:mb-3 tw:h-8 tw:w-2/3 tw:md:w-1/3`} />
      <div className={`${block} tw:mb-6 tw:h-4 tw:w-1/2 tw:md:w-1/4`} />
      <div className={`${block} tw:h-72 tw:rounded-lg tw:md:h-[420px]`} />
      <div className="tw:mt-8 tw:grid tw:gap-10 tw:md:grid-cols-[1fr_380px]">
        <div className="tw:space-y-3">
          <div className={`${block} tw:h-5 tw:w-1/2`} />
          <div className={`${block} tw:h-4`} />
          <div className={`${block} tw:h-4 tw:w-5/6`} />
        </div>
        <div className={`${block} tw:h-80 tw:rounded-lg`} />
      </div>
    </div>
  );
}

const CarDetails = () => {
  const { id } = useParams();
  const [car, setCar] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [cardPayments, setCardPayments] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(3);
  const [showSupport, setShowSupport] = useState(false);
  const [boxVisible, setBoxVisible] = useState(false);
  const bookBox = useRef(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [carData, reviewPage, avail] = await Promise.all([
        carsApi.get(id),
        carsApi.reviews(id, { limit: 50 }),
        carsApi.availability(id),
      ]);
      setCar(carData);
      setReviews(reviewPage.data);
      setAvailability(avail);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    configApi
      .get()
      .then((c) => setCardPayments(Boolean(c.card_payments)))
      .catch(() => setCardPayments(false));
  }, []);

  // Phones: hide the bottom price bar while the booking box itself is on screen.
  useEffect(() => {
    const el = bookBox.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setBoxVisible(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [car]);

  useEffect(() => {
    if (car) document.title = `${car.brand} ${car.model} in ${car.city} · AutoInnovates`;
  }, [car]);

  if (loading) return <Skeleton />;

  if (!car) {
    const missing = error?.status === 404 || !error;
    return (
      <div className="tw:mx-auto tw:max-w-md tw:px-5 tw:py-24 tw:text-center">
        <i className="bi bi-car-front tw:text-5xl tw:text-text-subtle" aria-hidden="true" />
        <h1 className="tw:mt-4 tw:mb-2 tw:text-2xl tw:font-bold">{missing ? "This car isn't listed anymore" : "We couldn't load this car"}</h1>
        <p className="tw:mb-6 tw:text-text-muted">
          {missing ? "The host may have removed it. There are plenty more nearby." : error.message}
        </p>
        <div className="tw:flex tw:justify-center tw:gap-3">
          {!missing && (
            <Button variant="secondary" onClick={() => { setLoading(true); load(); }}>
              Try again
            </Button>
          )}
          <Button to="/cars">Browse cars</Button>
        </div>
      </div>
    );
  }

  const name = `${car.brand} ${car.model}`;
  const rating = Number(car.rating) || 0;
  const reviewCount = Number(car.review_count) || 0;
  const specs = [car.car_type, car.seats && `${car.seats} seats`, car.transmission, car.fuel_type].filter(Boolean);
  const hasFeatures = activeFeatures(car.features).length > 0;
  const hostFirst = car.host?.name?.split(" ")[0] || "The host";
  const price = Number(car.price_per_day) || 0;

  return (
    <div className="tw:pb-24 tw:md:pb-16">
      <div className="tw:mx-auto tw:max-w-6xl tw:px-5 tw:pt-4 tw:md:px-8 tw:md:pt-6">
        <Link
          to="/cars"
          className="tw:mb-3 tw:inline-flex tw:items-center tw:gap-1.5 tw:text-sm tw:font-medium tw:text-text-muted tw:no-underline tw:hover:text-text"
        >
          <i className="bi bi-chevron-left" aria-hidden="true" /> All cars
        </Link>

        {/* Phones: photo first, then the title. Larger screens: title above the mosaic. */}
        <div className="tw:flex tw:flex-col">
          <header className="tw:order-2 tw:pt-5 tw:md:order-1 tw:md:pt-0 tw:md:pb-5">
            <h1 className="tw:m-0 tw:text-[1.625rem] tw:leading-tight tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">
              {name} <span className="tw:font-semibold tw:text-text-muted">{car.year}</span>
            </h1>
            <p className="tw:mt-2 tw:mb-0 tw:flex tw:flex-wrap tw:items-center tw:gap-x-1.5 tw:text-[0.9375rem]">
              {reviewCount > 0 ? (
                <a href="#reviews" className="tw:inline-flex tw:items-center tw:gap-1 tw:font-semibold tw:text-text tw:underline tw:underline-offset-4">
                  <FaStar className="tw:size-3.5 tw:text-primary" aria-hidden="true" />
                  {rating.toFixed(1)} · {reviewCount} review{reviewCount === 1 ? "" : "s"}
                </a>
              ) : (
                <span className="tw:font-semibold">New listing</span>
              )}
              <span className="tw:text-text-muted" aria-hidden="true">·</span>
              <span className="tw:text-text-muted">{car.city}</span>
              {car.total_trips > 0 && (
                <>
                  <span className="tw:text-text-muted" aria-hidden="true">·</span>
                  <span className="tw:text-text-muted">{car.total_trips} trips</span>
                </>
              )}
            </p>
          </header>
          <div className="tw:order-1 tw:md:order-2">
            <CarGallery images={car.images} title={name} />
          </div>
        </div>

        <div className="tw:mt-6 tw:grid tw:gap-x-16 tw:md:mt-10 tw:md:grid-cols-[minmax(0,1fr)_minmax(340px,380px)]">
          <div className="tw:min-w-0">
            {/* Host and the car at a glance */}
            <div className="tw:flex tw:items-center tw:justify-between tw:gap-4 tw:pb-8 tw:max-md:border-t tw:max-md:border-border tw:max-md:pt-6">
              <div className="tw:min-w-0">
                <p className="tw:m-0 tw:text-lg tw:font-semibold">Hosted by {car.host?.name || "a local host"}</p>
                <p className="tw:m-0 tw:mt-0.5 tw:text-text-muted">{specs.join(" · ")}</p>
              </div>
            </div>

            <Section>
              <ul className="tw:m-0 tw:list-none tw:space-y-5 tw:p-0">
                <Highlight icon="bi-calendar-check" title="Request to book">
                  Send a request for your dates. {hostFirst} confirms before anything is booked.
                </Highlight>
                <Highlight icon={cardPayments ? "bi-credit-card" : "bi-cash-coin"} title="Nothing to pay now">
                  {cardPayments
                    ? "Once the request is approved, pay by card or in cash at pickup."
                    : "Once the request is approved, pay in cash at pickup."}
                </Highlight>
                <Highlight icon="bi-house-door" title={`Pick up in ${car.city}`}>
                  Collect the car from its owner, not a rental counter.
                </Highlight>
              </ul>
            </Section>

            <Section title="About this car">
              <p className="tw:m-0 tw:whitespace-pre-line tw:leading-relaxed">
                {car.description || "The host hasn't added a description yet."}
              </p>
            </Section>

            {hasFeatures && (
              <Section title="What this car offers">
                <CarFeatures features={car.features} />
              </Section>
            )}

            <Section id="reviews">
              <ReviewsSection
                carId={car.id}
                hostId={car.host_id}
                reviews={reviews}
                rating={reviewCount > 0 ? rating : undefined}
                reviewCount={reviewCount}
                onChanged={load}
              />
            </Section>

            <Section title="Meet your host">
              <HostProfile host={car.host} city={car.city} />
            </Section>

            <Section>
              <p className="tw:m-0 tw:text-sm tw:text-text-muted">
                Something wrong with this listing?{" "}
                <button
                  type="button"
                  onClick={() => setShowSupport(true)}
                  className="tw:border-0 tw:bg-transparent tw:p-0 tw:font-semibold tw:text-text tw:underline tw:underline-offset-4"
                >
                  Contact support
                </button>
              </p>
            </Section>
          </div>

          <aside className="tw:max-md:border-t tw:max-md:border-border tw:max-md:pt-8">
            <div className="tw:md:sticky tw:md:top-28">
              <Bookings
                ref={bookBox}
                car={car}
                availability={availability}
                cardPayments={cardPayments}
                onRangeChange={setDays}
              />
            </div>
          </aside>
        </div>
      </div>

      {/* Phones: price and a shortcut to the booking box */}
      <div
        className={`tw:fixed tw:inset-x-0 tw:bottom-0 tw:z-(--tw-z-nav) tw:border-t tw:border-border tw:bg-surface tw:px-5 tw:py-3 tw:shadow-lg tw:transition-transform tw:duration-200 tw:ease-out tw:md:hidden ${
          boxVisible ? "tw:translate-y-full" : ""
        }`}
        aria-hidden={boxVisible || undefined}
      >
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-4">
          <div className="tw:min-w-0">
            <p className="tw:m-0">
              <span className="tw:text-lg tw:font-bold">{usd.format(price)}</span>
              <span className="tw:text-text-muted"> / day</span>
            </p>
            <p className="tw:m-0 tw:text-sm tw:text-text-muted">
              {usd.format(price * days)} for {days} day{days === 1 ? "" : "s"}
            </p>
          </div>
          <Button
            tabIndex={boxVisible ? -1 : undefined}
            onClick={() => bookBox.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
          >
            Check dates
          </Button>
        </div>
      </div>

      {showSupport && <SupportTicket carId={car.id} onClose={() => setShowSupport(false)} />}
    </div>
  );
};

export default CarDetails;
