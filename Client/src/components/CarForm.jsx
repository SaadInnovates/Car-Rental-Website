import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { carsApi } from "../api";
import { MAX_PHOTO_MB } from "../config";
import { FEATURE_CATEGORIES } from "../utils/car";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Sheet from "./ui/Sheet";

const MAX_PHOTOS = 10;
const YEAR_MAX = new Date().getFullYear() + 1;
const TYPES = ["Sedan", "Hatchback", "SUV", "Crossover", "Pickup", "Van", "Coupe", "Convertible", "Luxury"];
const TRANSMISSIONS = ["Automatic", "Manual"];
const FUELS = ["Petrol", "Diesel", "Hybrid", "Electric", "CNG"];

/** Pick-one pills backed by radio inputs. Keeps an existing value that isn't in the list. */
function Choice({ label, name, options, value, onChange, error }) {
  const all = value && !options.includes(value) ? [...options, value] : options;
  return (
    <fieldset className="tw:border-0 tw:p-0">
      <legend className="tw:mb-2 tw:p-0 tw:text-sm tw:font-semibold">{label}</legend>
      <div className="tw:flex tw:flex-wrap tw:gap-2">
        {all.map((o) => (
          <label
            key={o}
            className="tw:relative tw:cursor-pointer tw:rounded-pill tw:border tw:border-border-strong tw:bg-surface tw:px-4 tw:py-2 tw:text-sm tw:font-medium tw:transition-colors tw:duration-150 tw:hover:border-text tw:has-checked:border-inverse tw:has-checked:bg-inverse tw:has-checked:text-on-inverse tw:has-focus-visible:outline-2 tw:has-focus-visible:outline-offset-2 tw:has-focus-visible:outline-primary"
          >
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="tw:sr-only" />
            {o}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="tw:mt-2 tw:mb-0 tw:text-sm tw:text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="tw:grid tw:gap-x-10 tw:gap-y-4 tw:border-t tw:border-border tw:py-8 tw:md:grid-cols-[13rem_1fr]">
      <div>
        <h2 className="tw:m-0 tw:text-lg tw:font-bold">{title}</h2>
        {description && <p className="tw:mt-1 tw:mb-0 tw:text-sm tw:text-text-muted">{description}</p>}
      </div>
      <div className="tw:min-w-0 tw:space-y-5">{children}</div>
    </section>
  );
}

/** Photo grid for a saved car: upload several at once, delete with confirmation; the first is the cover. */
function Photos({ images, onUpload, onDelete, uploading }) {
  const input = useRef(null);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const room = MAX_PHOTOS - images.length;

  const pick = (e) => {
    const files = [...(e.target.files ?? [])].slice(0, room);
    e.target.value = "";
    if (files.length) onUpload(files);
  };

  return (
    <>
      <div className="tw:grid tw:grid-cols-2 tw:gap-3 tw:sm:grid-cols-3">
        {images.map((img, i) => (
          <figure key={img.id} className="tw:relative tw:m-0 tw:overflow-hidden tw:rounded-md tw:bg-surface-alt">
            <img src={img.thumb_url || img.image_url} alt={`Photo ${i + 1}`} className="tw:aspect-[4/3] tw:w-full tw:object-cover" />
            {i === 0 && (
              <figcaption className="tw:absolute tw:top-2 tw:left-2 tw:rounded-pill tw:bg-surface tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold tw:shadow-sm">
                Cover
              </figcaption>
            )}
            <button
              type="button"
              onClick={() => setConfirm(img)}
              aria-label={`Delete photo ${i + 1}`}
              className="tw:absolute tw:top-2 tw:right-2 tw:flex tw:size-8 tw:items-center tw:justify-center tw:rounded-pill tw:border-0 tw:bg-surface tw:text-text tw:shadow-sm tw:hover:bg-surface-alt"
            >
              <i className="bi bi-trash3" aria-hidden="true" />
            </button>
          </figure>
        ))}
        {room > 0 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={uploading}
            className="tw:flex tw:aspect-[4/3] tw:flex-col tw:items-center tw:justify-center tw:gap-1 tw:rounded-md tw:border-2 tw:border-dashed tw:border-border-strong tw:bg-transparent tw:text-sm tw:font-semibold tw:text-text tw:transition-colors tw:duration-150 tw:hover:border-text tw:disabled:cursor-wait tw:disabled:opacity-60"
          >
            <i className={`bi ${uploading ? "bi-hourglass-split" : "bi-plus-lg"} tw:text-xl`} aria-hidden="true" />
            {uploading ? "Uploading…" : "Add photos"}
          </button>
        )}
      </div>
      <p className="tw:m-0 tw:text-sm tw:text-text-muted">
        {images.length} of {MAX_PHOTOS} photos · JPEG, PNG, WebP or AVIF up to {MAX_PHOTO_MB} MB. The first photo is the cover renters see in search.
      </p>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} className="tw:hidden" tabIndex={-1} aria-hidden="true" />

      {confirm && (
        <Sheet
          title="Delete this photo?"
          onClose={() => setConfirm(null)}
          footer={
            <div className="tw:flex tw:justify-end tw:gap-3">
              <Button variant="ghost" onClick={() => setConfirm(null)}>
                Keep it
              </Button>
              <Button
                variant="danger"
                loading={deleting}
                onClick={async () => {
                  setDeleting(true);
                  await onDelete(confirm.id);
                  setDeleting(false);
                  setConfirm(null);
                }}
              >
                Delete photo
              </Button>
            </div>
          }
        >
          <img src={confirm.thumb_url || confirm.image_url} alt="" className="tw:aspect-[4/3] tw:w-full tw:rounded-md tw:object-cover" />
        </Sheet>
      )}
    </>
  );
}

/**
 * The add / edit car page. `photos` is null when adding (photos come after the car exists),
 * otherwise { images, onUpload, onDelete, uploading }.
 */
export default function CarForm({ title, data, setData, onSubmit, saving, submitLabel, notice, backTo, backLabel, adminMode, photos, loaded = true }) {
  const [options, setOptions] = useState({ cities: [], types: [] });
  const [typeMissing, setTypeMissing] = useState(false);

  useEffect(() => {
    document.title = `${title} · AutoInnovates`;
    carsApi
      .filters()
      .then((o) => setOptions({ cities: o.cities ?? [], types: o.types ?? [] }))
      .catch(() => {});
  }, [title]);

  const set = (name) => (e) => setData((d) => ({ ...d, [name]: e.target.value }));
  const setValue = (name) => (v) => setData((d) => ({ ...d, [name]: v }));
  const toggle = (group, key) =>
    setData((d) => ({
      ...d,
      features_json: { ...d.features_json, [group]: { ...d.features_json?.[group], [key]: !d.features_json?.[group]?.[key] } },
    }));
  const typeList = [...new Set([...TYPES, ...options.types])];
  const featureCount = Object.values(data.features_json ?? {}).reduce((n, g) => n + Object.values(g ?? {}).filter(Boolean).length, 0);

  return (
    <div className="tw:mx-auto tw:max-w-4xl tw:px-5 tw:pt-6 tw:pb-20 tw:md:px-8 tw:md:pt-8">
      <Link to={backTo} className="tw:inline-flex tw:items-center tw:gap-1.5 tw:text-sm tw:font-semibold tw:text-text tw:no-underline tw:hover:underline">
        <i className="bi bi-arrow-left" aria-hidden="true" /> {backLabel}
      </Link>
      <div className="tw:mt-4 tw:mb-6 tw:flex tw:flex-wrap tw:items-center tw:gap-3">
        <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">{title}</h1>
        {adminMode && <span className="tw:rounded-pill tw:bg-inverse tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold tw:text-on-inverse">Admin</span>}
      </div>

      {notice && (
        <Alert tone={notice.type} className="tw:mb-6">
          {notice.text}
        </Alert>
      )}

      <Section title="Photos" description="Bright, wide shots of the outside first, then the inside.">
        {photos ? (
          <Photos {...photos} />
        ) : (
          <p className="tw:m-0 tw:rounded-md tw:bg-surface-alt tw:px-4 tw:py-3 tw:text-[0.9375rem]">
            <i className="bi bi-images tw:mr-2" aria-hidden="true" />
            Save the details first. Photo upload opens right after.
          </p>
        )}
      </Section>

      <form
        onSubmit={(e) => {
          if (!data.car_type) {
            e.preventDefault();
            setTypeMissing(true);
            return;
          }
          onSubmit(e);
        }}
        aria-busy={!loaded}
      >
        <fieldset disabled={!loaded} className="tw:m-0 tw:min-w-0 tw:border-0 tw:p-0">
          <Section title="The car">
            <div className="tw:grid tw:gap-5 tw:sm:grid-cols-2">
              <Field label="Brand" value={data.brand} onChange={set("brand")} required maxLength={60} placeholder="Toyota" />
              <Field label="Model" value={data.model} onChange={set("model")} required maxLength={60} placeholder="Corolla Altis" />
              <Field label="Year" type="number" inputMode="numeric" value={data.year} onChange={set("year")} required min={1950} max={YEAR_MAX} placeholder="2021" />
              <Field label="Seats" type="number" inputMode="numeric" value={data.seats} onChange={set("seats")} min={1} max={60} placeholder="5" />
            </div>
            <Choice
              label="Type"
              name="car_type"
              options={typeList}
              value={data.car_type}
              onChange={(v) => {
                setTypeMissing(false);
                setValue("car_type")(v);
              }}
              error={typeMissing ? "Pick the type of car." : undefined}
            />
            <Choice label="Transmission" name="transmission" options={TRANSMISSIONS} value={data.transmission} onChange={setValue("transmission")} />
            <Choice label="Fuel" name="fuel_type" options={FUELS} value={data.fuel_type} onChange={setValue("fuel_type")} />
          </Section>

          <Section title="Where and how much" description="Renters search by city. You can change the price any time.">
            <div className="tw:grid tw:gap-5 tw:sm:grid-cols-2">
              <Field label="City" value={data.city} onChange={set("city")} required maxLength={80} list="car-cities" placeholder="Lahore" autoComplete="address-level2" />
              <Field
                label="Price per day (USD)"
                type="number"
                inputMode="decimal"
                value={data.price_per_day}
                onChange={set("price_per_day")}
                required
                min={1}
                step="0.01"
                placeholder="45"
              />
            </div>
            <datalist id="car-cities">
              {options.cities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Section>

          <Section title="Description" description="What makes the car good to drive, and anything renters should know.">
            <Field
              as="textarea"
              label="About this car (optional)"
              value={data.description}
              onChange={set("description")}
              maxLength={5000}
              rows={5}
              hint={`${(data.description ?? "").length} / 5000`}
            />
          </Section>

          <Section title="Features" description={featureCount ? `${featureCount} selected` : "Tick everything the car has."}>
            {Object.entries(FEATURE_CATEGORIES).map(([group, items]) => (
              <fieldset key={group} className="tw:border-0 tw:p-0">
                <legend className="tw:mb-2 tw:p-0 tw:text-sm tw:font-semibold">{group}</legend>
                <div className="tw:grid tw:gap-2 tw:sm:grid-cols-2">
                  {items.map((f) => (
                    <label
                      key={f.key}
                      className="tw:flex tw:cursor-pointer tw:items-center tw:gap-3 tw:rounded-md tw:border tw:border-border tw:bg-surface tw:px-3.5 tw:py-2.5 tw:text-[0.9375rem] tw:transition-colors tw:duration-150 tw:hover:border-text tw:has-checked:border-text tw:has-focus-visible:outline-2 tw:has-focus-visible:outline-offset-2 tw:has-focus-visible:outline-primary"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(data.features_json?.[group]?.[f.key])}
                        onChange={() => toggle(group, f.key)}
                        className="tw:size-4 tw:shrink-0 tw:accent-inverse"
                      />
                      <i className={`bi ${f.icon} tw:text-text-muted`} aria-hidden="true" />
                      {f.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </Section>

          <div className="tw:flex tw:flex-wrap tw:items-center tw:justify-end tw:gap-3 tw:border-t tw:border-border tw:pt-6">
            <Button variant="ghost" to={backTo}>
              Cancel
            </Button>
            <Button type="submit" size="lg" loading={saving}>
              {submitLabel}
            </Button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
