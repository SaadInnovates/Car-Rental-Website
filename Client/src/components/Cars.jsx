import { useEffect, useId, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import { carsApi } from "../api";
import Button from "./ui/Button";
import CarCard from "./ui/CarCard";
import Sheet from "./ui/Sheet";

const LIMIT = 20;
const SORTS = [
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["rating", "Top rated"],
];

/** The search lives in the URL (/cars?city=Lahore&start=…), so back, refresh and shared links keep it. */
function readQuery(params) {
  return {
    city: params.get("city") ?? "",
    start: params.get("start") ?? "",
    end: params.get("end") ?? "",
    type: params.get("type") ?? "",
    brands: (params.get("brand") ?? "").split(",").filter(Boolean),
    min: params.get("min") ?? "",
    max: params.get("max") ?? "",
    sort: params.get("sort") ?? "newest",
  };
}

/** URL query → API params (empty values dropped). */
function toApi(q, page) {
  const params = {
    page,
    limit: LIMIT,
    city: q.city.trim(),
    brand: q.brands.join(","),
    type: q.type,
    minPrice: q.min,
    maxPrice: q.max,
    startDate: q.start && q.end ? q.start : "",
    endDate: q.start && q.end ? q.end : "",
    sort: q.sort,
  };
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));
}

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the visitor's time zone
const shortDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const tripLength = (start, end) =>
  start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1 : 0;

/* ---------- search bar ---------- */

function SearchBar({ query, cities, onSearch }) {
  const [city, setCity] = useState(query.city);
  const [start, setStart] = useState(query.start);
  const [end, setEnd] = useState(query.end);
  const [error, setError] = useState("");
  const listId = useId();

  const submit = (e) => {
    e.preventDefault();
    if (Boolean(start) !== Boolean(end)) {
      setError(start ? "Add a return date too." : "Add a pickup date too.");
      return;
    }
    if (start && end < start) {
      setError("The return date can't be before pickup.");
      return;
    }
    setError("");
    onSearch({ city: city.trim(), start, end });
  };

  const seg = "tw:flex tw:min-w-0 tw:flex-1 tw:flex-col tw:px-5 tw:py-2.5 tw:max-md:px-4 tw:md:py-3";
  const lab = "tw:text-xs tw:font-bold tw:text-text";
  const inp =
    "tw:w-full tw:min-w-0 tw:border-0 tw:bg-transparent tw:p-0 tw:text-[0.9375rem] tw:text-text tw:outline-none tw:placeholder:text-text-muted";

  return (
    <form onSubmit={submit} role="search" aria-label="Search cars">
      <div className="tw:flex tw:flex-col tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:shadow-md tw:md:flex-row tw:md:items-center tw:md:rounded-pill tw:md:pr-2">
        <label className={`${seg} tw:md:flex-[1.4]`}>
          <span className={lab}>Where</span>
          <input
            className={inp}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Any city"
            list={listId}
            autoComplete="off"
          />
          <datalist id={listId}>
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <span className="tw:mx-5 tw:h-px tw:bg-border tw:md:mx-0 tw:md:h-8 tw:md:w-px" aria-hidden="true" />
        {/* Phones: pickup and return share a row. From md up the wrapper dissolves into the pill. */}
        <div className="tw:flex tw:items-center tw:md:contents">
          <label className={seg}>
            <span className={lab}>Pickup</span>
            <input type="date" className={inp} value={start} min={today()} onChange={(e) => setStart(e.target.value)} />
          </label>
          <span className="tw:h-8 tw:w-px tw:shrink-0 tw:bg-border" aria-hidden="true" />
          <label className={seg}>
            <span className={lab}>Return</span>
            <input type="date" className={inp} value={end} min={start || today()} onChange={(e) => setEnd(e.target.value)} />
          </label>
        </div>
        <div className="tw:p-3 tw:pt-1 tw:md:p-0">
          <Button type="submit" size="lg" className="tw:w-full tw:md:w-auto tw:md:px-6" aria-label="Search">
            <FaSearch className="tw:size-4" aria-hidden="true" />
            <span className="tw:md:sr-only tw:lg:not-sr-only">Search</span>
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="tw:mt-2 tw:mb-0 tw:px-2 tw:text-sm tw:text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

/* ---------- filters sheet ---------- */

function FiltersSheet({ query, brands, price, onApply, onClose }) {
  const [min, setMin] = useState(query.min);
  const [max, setMax] = useState(query.max);
  const [picked, setPicked] = useState(query.brands);
  const toggle = (b) => setPicked((p) => (p.includes(b) ? p.filter((x) => x !== b) : [...p, b]));
  const invalid = min !== "" && max !== "" && Number(max) < Number(min);

  const money =
    "tw:h-12 tw:w-full tw:rounded-md tw:border tw:border-border-strong tw:bg-surface tw:pl-7 tw:pr-3 tw:text-[0.9375rem] tw:text-text tw:outline-none tw:focus:border-text tw:focus:ring-2 tw:focus:ring-primary/30 " +
    "tw:[appearance:textfield] tw:[&::-webkit-inner-spin-button]:appearance-none tw:[&::-webkit-outer-spin-button]:appearance-none";

  return (
    <Sheet
      title="Filters"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={() => {
              setMin("");
              setMax("");
              setPicked([]);
            }}
            className="tw:border-0 tw:bg-transparent tw:p-0 tw:font-semibold tw:text-text tw:underline tw:underline-offset-4"
          >
            Clear all
          </button>
          <Button disabled={invalid} onClick={() => onApply({ min, max, brands: picked })}>
            Show cars
          </Button>
        </>
      }
    >
      <fieldset className="tw:m-0 tw:border-0 tw:p-0">
        <legend className="tw:mb-1 tw:text-lg tw:font-bold">Price per day</legend>
        {price?.min != null && (
          <p className="tw:mb-4 tw:text-sm tw:text-text-muted">
            Cars on AutoInnovates cost ${Math.floor(price.min)} to ${Math.ceil(price.max)} a day.
          </p>
        )}
        <div className="tw:flex tw:items-center tw:gap-3">
          <label className="tw:relative tw:flex-1">
            <span className="tw:mb-1 tw:block tw:text-xs tw:font-semibold tw:text-text-muted">Minimum</span>
            <span className="tw:absolute tw:bottom-3 tw:left-3 tw:text-text-muted" aria-hidden="true">$</span>
            <input type="number" inputMode="numeric" min="0" className={money} value={min} onChange={(e) => setMin(e.target.value)} />
          </label>
          <span className="tw:mt-5 tw:text-text-muted" aria-hidden="true">–</span>
          <label className="tw:relative tw:flex-1">
            <span className="tw:mb-1 tw:block tw:text-xs tw:font-semibold tw:text-text-muted">Maximum</span>
            <span className="tw:absolute tw:bottom-3 tw:left-3 tw:text-text-muted" aria-hidden="true">$</span>
            <input type="number" inputMode="numeric" min="0" className={money} value={max} onChange={(e) => setMax(e.target.value)} />
          </label>
        </div>
        {invalid && (
          <p role="alert" className="tw:mt-2 tw:mb-0 tw:text-sm tw:text-danger">
            The maximum should be at least the minimum.
          </p>
        )}
      </fieldset>

      {brands.length > 0 && (
        <fieldset className="tw:mt-8 tw:mb-0 tw:border-0 tw:border-t tw:border-border tw:p-0 tw:pt-8">
          <legend className="tw:float-left tw:mb-4 tw:w-full tw:text-lg tw:font-bold">Brand</legend>
          <div className="tw:clear-both tw:flex tw:flex-wrap tw:gap-2">
            {brands.map((b) => (
              <Chip key={b} active={picked.includes(b)} onClick={() => toggle(b)}>
                {b}
              </Chip>
            ))}
          </div>
        </fieldset>
      )}
    </Sheet>
  );
}

function Chip({ active, onClick, children, className = "" }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`tw:inline-flex tw:h-10 tw:shrink-0 tw:items-center tw:gap-2 tw:rounded-pill tw:border tw:px-4 tw:text-sm tw:font-medium tw:whitespace-nowrap tw:transition-colors tw:duration-150 ${
        active
          ? "tw:border-text tw:bg-inverse tw:text-on-inverse"
          : "tw:border-border-strong tw:bg-surface tw:text-text tw:hover:border-text"
      } ${className}`}
    >
      {children}
    </button>
  );
}

function CardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="tw:aspect-[4/3] tw:animate-pulse tw:rounded-md tw:bg-surface-alt" />
      <div className="tw:mt-3 tw:h-4 tw:w-2/3 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
      <div className="tw:mt-2 tw:h-3.5 tw:w-1/2 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
      <div className="tw:mt-2 tw:h-3.5 tw:w-1/3 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
    </div>
  );
}

/* ---------- page ---------- */

const Cars = () => {
  const [params, setParams] = useSearchParams();
  const key = params.toString();
  const query = useMemo(() => readQuery(new URLSearchParams(key)), [key]);

  const [options, setOptions] = useState({ cities: [], brands: [], types: [], price: null });
  const [pageFor, setPageFor] = useState({ key, page: 1 });
  const page = pageFor.key === key ? pageFor.page : 1; // a new search starts again at page 1
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState({ key: null, page: 0, cars: [], meta: null, error: null });
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    carsApi
      .filters()
      .then((f) => setOptions({ cities: f.cities ?? [], brands: f.brands ?? [], types: f.types ?? [], price: f.price ?? null }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    carsApi
      .search(toApi(readQuery(new URLSearchParams(key)), page))
      .then((res) => {
        if (cancelled) return;
        setResult((prev) => ({
          key,
          page,
          cars: page === 1 || prev.key !== key ? res.data : [...prev.cars, ...res.data],
          meta: res.meta,
          error: null,
        }));
      })
      .catch((err) => {
        if (!cancelled) setResult((prev) => ({ ...prev, key, page, error: err.message }));
      });
    return () => {
      cancelled = true;
    };
  }, [key, page, retry]);

  const loading = result.key !== key || result.page !== page;
  const firstLoad = loading && (result.key !== key || page === 1);
  const cars = result.key === key ? result.cars : [];
  const total = result.key === key ? result.meta?.total ?? 0 : 0;
  const hasMore = result.meta && result.key === key && result.meta.page < result.meta.totalPages;
  const tripDays = tripLength(query.start, query.end);
  const extraFilters = query.brands.length + (query.min ? 1 : 0) + (query.max ? 1 : 0);
  const anyFilter = Boolean(query.city || query.start || query.type || extraFilters);

  /** Merge changes into the URL; empty values are removed. */
  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      const value = Array.isArray(v) ? v.join(",") : v;
      if (value === "" || value == null || (k === "sort" && value === "newest")) next.delete(k);
      else next.set(k, value);
    }
    setParams(next);
  };
  const clearAll = () => setParams(new URLSearchParams());

  useEffect(() => {
    document.title = `${query.city ? `Cars in ${query.city}` : "Find a car"} · AutoInnovates`;
  }, [query.city]);

  const heading = query.city ? `Cars in ${query.city}` : "All cars";
  const summary = [
    firstLoad ? "Searching…" : `${total} car${total === 1 ? "" : "s"}`,
    query.start && query.end && `${shortDate(query.start)} – ${shortDate(query.end)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="tw:mx-auto tw:max-w-7xl tw:px-5 tw:pt-6 tw:pb-20 tw:md:px-8 tw:md:pt-8">
      <div className="tw:mx-auto tw:max-w-4xl">
        {/* keyed by the URL so the fields follow back/forward navigation */}
        <SearchBar key={`${query.city}|${query.start}|${query.end}`} query={query} cities={options.cities} onSearch={update} />
      </div>

      <div className="tw:mt-6 tw:flex tw:items-center tw:gap-2 tw:md:mt-8">
        <div className="tw:-my-1 tw:flex tw:min-w-0 tw:flex-1 tw:gap-2 tw:overflow-x-auto tw:py-1 tw:[scrollbar-width:none]">
          <Chip active={!query.type} onClick={() => update({ type: "" })}>
            All types
          </Chip>
          {options.types.map((t) => (
            <Chip key={t} active={query.type.toLowerCase() === t.toLowerCase()} onClick={() => update({ type: t })}>
              {t}
            </Chip>
          ))}
        </div>
        <Chip active={extraFilters > 0} onClick={() => setFiltersOpen(true)} className="tw:shadow-sm">
          <i className="bi bi-sliders" aria-hidden="true" />
          Filters
          {extraFilters > 0 && (
            <span className="tw:flex tw:size-5 tw:items-center tw:justify-center tw:rounded-pill tw:bg-primary tw:text-xs tw:font-bold tw:text-on-primary">
              {extraFilters}
            </span>
          )}
        </Chip>
      </div>

      <div className="tw:mt-8 tw:mb-6 tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
        <div>
          <h1 className="tw:m-0 tw:text-2xl tw:font-extrabold tw:tracking-tight tw:md:text-[1.75rem]">{heading}</h1>
          <p className="tw:mt-1 tw:mb-0 tw:text-text-muted" aria-live="polite">
            {summary}
          </p>
        </div>
        <label className="tw:flex tw:items-center tw:gap-2 tw:text-sm">
          <span className="tw:text-text-muted">Sort by</span>
          <select
            value={query.sort}
            onChange={(e) => update({ sort: e.target.value })}
            className="tw:h-10 tw:rounded-pill tw:border tw:border-border-strong tw:bg-surface tw:pr-8 tw:pl-4 tw:font-semibold tw:text-text tw:outline-none tw:focus:border-text"
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      {result.error && result.key === key && (
        <div role="alert" className="tw:mb-8 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-3 tw:rounded-md tw:bg-danger-soft tw:px-4 tw:py-3 tw:text-danger">
          <span>Couldn't load cars: {result.error}</span>
          <Button variant="secondary" size="sm" onClick={() => setRetry((n) => n + 1)}>
            Try again
          </Button>
        </div>
      )}

      {firstLoad ? (
        <div className="tw:grid tw:grid-cols-1 tw:gap-x-6 tw:gap-y-10 tw:sm:grid-cols-2 tw:lg:grid-cols-3 tw:xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : cars.length > 0 ? (
        <>
          <ul className="tw:m-0 tw:grid tw:list-none tw:grid-cols-1 tw:gap-x-6 tw:gap-y-10 tw:p-0 tw:sm:grid-cols-2 tw:lg:grid-cols-3 tw:xl:grid-cols-4">
            {cars.map((car) => (
              <li key={car.id}>
                <CarCard car={car} tripDays={tripDays} />
              </li>
            ))}
          </ul>
          <div className="tw:mt-12 tw:flex tw:flex-col tw:items-center tw:gap-3">
            <p className="tw:m-0 tw:text-sm tw:text-text-muted">
              Showing {cars.length} of {total}
            </p>
            {hasMore && (
              <Button variant="secondary" loading={loading} onClick={() => setPageFor({ key, page: page + 1 })}>
                Show more cars
              </Button>
            )}
          </div>
        </>
      ) : (
        !result.error && (
          <div className="tw:mx-auto tw:max-w-md tw:py-16 tw:text-center">
            <i className="bi bi-car-front tw:text-5xl tw:text-text-subtle" aria-hidden="true" />
            <h2 className="tw:mt-4 tw:mb-2 tw:text-xl tw:font-bold">No cars match your search</h2>
            <p className="tw:mb-6 tw:text-text-muted">
              {query.start
                ? "Every match is booked for those dates. Try other dates or fewer filters."
                : "Try a nearby city or fewer filters."}
            </p>
            {anyFilter && <Button onClick={clearAll}>Clear search</Button>}
          </div>
        )
      )}

      {filtersOpen && (
        <FiltersSheet
          query={query}
          brands={options.brands}
          price={options.price}
          onClose={() => setFiltersOpen(false)}
          onApply={(f) => {
            update({ min: f.min, max: f.max, brand: f.brands });
            setFiltersOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default Cars;
