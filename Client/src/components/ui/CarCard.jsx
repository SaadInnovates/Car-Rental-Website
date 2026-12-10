import { useState } from "react";
import { Link } from "react-router-dom";
import { FaCar, FaStar } from "react-icons/fa";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0 });

/**
 * Photo-first listing card (DESIGN-BRIEF.md: Airbnb-style cards, 12px radius, soft motion).
 * The whole card is one link, so it is a single tab stop with a readable name.
 *
 * @param {object} car       a car summary from GET /cars
 * @param {number} tripDays  when the renter picked dates, also show the trip total
 */
export default function CarCard({ car, tripDays = 0 }) {
  const [broken, setBroken] = useState(false);
  const name = `${car.brand} ${car.model}`;
  const rating = Number(car.rating) || 0;
  const reviews = Number(car.review_count) || 0;
  const specs = [car.seats && `${car.seats} seats`, car.transmission, car.fuel_type].filter(Boolean);
  const badge = reviews >= 10 && rating >= 4.8 ? "Renter favourite" : reviews === 0 ? "New" : null;
  const showImage = car.image_url && !broken;

  return (
    <Link
      to={`/cars/${car.id}`}
      className="tw:group tw:block tw:text-text tw:no-underline tw:hover:text-text"
    >
      <div className="tw:relative tw:aspect-[4/3] tw:overflow-hidden tw:rounded-md tw:bg-surface-alt">
        {showImage ? (
          <img
            src={car.image_url}
            alt=""
            loading="lazy"
            onError={() => setBroken(true)}
            className="tw:size-full tw:object-cover tw:transition-transform tw:duration-300 tw:ease-out tw:group-hover:scale-[1.03]"
          />
        ) : (
          <div className="tw:flex tw:size-full tw:items-center tw:justify-center tw:text-text-subtle">
            <FaCar className="tw:size-10" aria-hidden="true" />
          </div>
        )}
        {badge && (
          <span className="tw:absolute tw:left-3 tw:top-3 tw:rounded-pill tw:bg-surface/95 tw:px-3 tw:py-1 tw:text-xs tw:font-semibold tw:shadow-sm">
            {badge}
          </span>
        )}
      </div>

      <div className="tw:mt-3 tw:space-y-0.5">
        <div className="tw:flex tw:items-baseline tw:justify-between tw:gap-3">
          <h3 className="tw:m-0 tw:truncate tw:text-[0.9375rem] tw:font-semibold tw:leading-snug">{name}</h3>
          {reviews > 0 && (
            <span className="tw:flex tw:shrink-0 tw:items-center tw:gap-1 tw:text-sm">
              <FaStar className="tw:size-3 tw:text-primary" aria-hidden="true" />
              <span className="tw:font-medium">{rating.toFixed(1)}</span>
              <span className="tw:text-text-muted">
                ({reviews}
                <span className="tw:sr-only"> reviews</span>)
              </span>
            </span>
          )}
        </div>
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">
          {car.year} · {car.car_type} · {car.city}
        </p>
        {specs.length > 0 && <p className="tw:m-0 tw:text-sm tw:text-text-muted">{specs.join(" · ")}</p>}
        <p className="tw:m-0 tw:pt-1.5 tw:text-[0.9375rem]">
          <span className="tw:font-bold">{usd.format(car.price_per_day)}</span>
          <span className="tw:text-text-muted"> / day</span>
          {tripDays > 0 && (
            <span className="tw:text-text-muted">
              {" · "}
              <span className="tw:underline tw:decoration-border-strong tw:underline-offset-2">
                {usd.format(car.price_per_day * tripDays)} total
              </span>
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}
