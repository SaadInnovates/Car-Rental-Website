import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { carsApi } from "../api";
import CarCard from "./ui/CarCard";

const rowItem = "tw:w-[78%] tw:shrink-0 tw:snap-start tw:sm:w-[300px] tw:lg:w-[calc((100%-4.5rem)/4)]";

/** Home page, below the film: a swipeable row of the best-rated cars. */
const CarCardsSection = () => {
  const [cars, setCars] = useState(null); // null while loading
  const row = useRef(null);

  useEffect(() => {
    carsApi
      .search({ sort: "rating", limit: 12 })
      .then((res) => setCars(res.data))
      .catch(() => setCars([]));
  }, []);

  const scroll = (dir) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.9, behavior: "smooth" });
  const arrow =
    "tw:flex tw:size-9 tw:items-center tw:justify-center tw:rounded-pill tw:border tw:border-border-strong tw:bg-surface tw:text-text tw:transition-colors tw:hover:border-text";

  if (cars?.length === 0) return null; // nothing listed yet: the film's call to action is enough

  return (
    <section aria-labelledby="top-rated" className="tw:mx-auto tw:max-w-7xl tw:px-5 tw:py-14 tw:md:px-8 tw:md:py-20">
      <div className="tw:mb-6 tw:flex tw:items-end tw:justify-between tw:gap-4">
        <div>
          <h2 id="top-rated" className="tw:m-0 tw:text-2xl tw:font-extrabold tw:tracking-tight tw:md:text-[1.75rem]">
            Top-rated cars
          </h2>
          <p className="tw:mt-1 tw:mb-0 tw:text-text-muted">The cars renters rate highest right now.</p>
        </div>
        <div className="tw:flex tw:items-center tw:gap-3">
          <Link to="/cars?sort=rating" className="tw:font-semibold tw:whitespace-nowrap tw:text-text tw:underline tw:underline-offset-4">
            See all
          </Link>
          <div className="tw:hidden tw:gap-2 tw:md:flex">
            <button type="button" className={arrow} onClick={() => scroll(-1)} aria-label="Scroll left">
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <button type="button" className={arrow} onClick={() => scroll(1)} aria-label="Scroll right">
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <ul
        ref={row}
        className="tw:-mx-5 tw:m-0 tw:flex tw:list-none tw:snap-x tw:snap-mandatory tw:scroll-px-5 tw:gap-6 tw:overflow-x-auto tw:px-5 tw:pb-2 tw:[scrollbar-width:none] tw:md:mx-0 tw:md:scroll-px-0 tw:md:px-0"
      >
        {cars === null
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className={rowItem} aria-hidden="true">
                <div className="tw:aspect-[4/3] tw:animate-pulse tw:rounded-md tw:bg-surface-alt" />
                <div className="tw:mt-3 tw:h-4 tw:w-2/3 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
                <div className="tw:mt-2 tw:h-3.5 tw:w-1/2 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
              </li>
            ))
          : cars.map((car) => (
              <li key={car.id} className={rowItem}>
                <CarCard car={car} />
              </li>
            ))}
      </ul>
    </section>
  );
};

export default CarCardsSection;
