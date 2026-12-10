import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_CAR_IMAGE } from "../config";

/**
 * Car photos. Phones: a full-width swipe carousel with a counter. Larger screens: a mosaic of up
 * to five photos. Any photo opens a fullscreen viewer (Esc closes, arrow keys move).
 */
const CarGallery = ({ images = [], title = "Car" }) => {
  const urls = images.map((img) => img.image_url).filter(Boolean);
  const photos = urls.length > 0 ? urls : [DEFAULT_CAR_IMAGE];
  const count = photos.length;

  const [viewer, setViewer] = useState(null); // index of the photo open fullscreen, or null
  const [slide, setSlide] = useState(0);
  const track = useRef(null);

  const onScroll = () => {
    const el = track.current;
    if (el) setSlide(Math.round(el.scrollLeft / el.clientWidth));
  };

  const tiles = photos.slice(0, 5);
  const mosaic =
    count >= 3
      ? "tw:grid-cols-4 tw:grid-rows-2"
      : count === 2
        ? "tw:grid-cols-2 tw:grid-rows-1"
        : "tw:grid-cols-1 tw:grid-rows-1";

  return (
    <>
      {/* Phones: swipe */}
      <div className="tw:relative tw:-mx-5 tw:md:hidden">
        <div
          ref={track}
          onScroll={onScroll}
          className="tw:flex tw:snap-x tw:snap-mandatory tw:overflow-x-auto tw:[scrollbar-width:none]"
        >
          {photos.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setViewer(i)}
              className="tw:aspect-[4/3] tw:w-full tw:shrink-0 tw:snap-center tw:border-0 tw:bg-surface-alt tw:p-0"
              aria-label={`Open photo ${i + 1} of ${count}`}
            >
              <img src={src} alt="" className="tw:size-full tw:object-cover" loading={i ? "lazy" : "eager"} />
            </button>
          ))}
        </div>
        {count > 1 && (
          <span className="tw:pointer-events-none tw:absolute tw:bottom-3 tw:right-3 tw:rounded-pill tw:bg-inverse/70 tw:px-2.5 tw:py-1 tw:text-xs tw:font-semibold tw:text-on-inverse">
            {slide + 1} / {count}
          </span>
        )}
      </div>

      {/* Tablets and up: mosaic */}
      <div
        className={`tw:relative tw:hidden tw:h-[clamp(320px,42vw,460px)] tw:gap-2 tw:overflow-hidden tw:rounded-lg tw:md:grid ${mosaic}`}
      >
        {tiles.map((src, i) => (
          <button
            key={src + i}
            type="button"
            onClick={() => setViewer(i)}
            aria-label={`Open photo ${i + 1} of ${count}`}
            className={`tw:group tw:relative tw:overflow-hidden tw:border-0 tw:bg-surface-alt tw:p-0 ${
              i === 0 && count >= 3 ? "tw:col-span-2 tw:row-span-2" : ""
            } ${count === 3 && i > 0 ? "tw:col-span-2" : ""} ${count === 4 && i === 3 ? "tw:col-span-2" : ""}`}
          >
            <img
              src={src}
              alt=""
              className="tw:size-full tw:object-cover tw:transition tw:duration-300 tw:ease-out tw:group-hover:brightness-90"
            />
          </button>
        ))}
        {count > 1 && (
          <button
            type="button"
            onClick={() => setViewer(0)}
            className="tw:absolute tw:bottom-4 tw:right-4 tw:inline-flex tw:items-center tw:gap-2 tw:rounded-pill tw:border tw:border-text tw:bg-surface tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:text-text tw:shadow-sm tw:transition-colors tw:hover:bg-surface-alt"
          >
            <i className="bi bi-grid-3x3-gap" aria-hidden="true" />
            Show all {count} photos
          </button>
        )}
      </div>

      {viewer !== null && (
        <PhotoViewer photos={photos} start={viewer} title={title} onClose={() => setViewer(null)} />
      )}
    </>
  );
};

function PhotoViewer({ photos, start, title, onClose }) {
  const [index, setIndex] = useState(start);
  const closeBtn = useRef(null);
  const count = photos.length;
  const go = useCallback((d) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    const opener = document.activeElement;
    closeBtn.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, [go, onClose]);

  const nav =
    "tw:absolute tw:top-1/2 tw:-translate-y-1/2 tw:flex tw:size-11 tw:items-center tw:justify-center tw:rounded-pill tw:border-0 tw:bg-surface/15 tw:text-xl tw:text-on-inverse tw:transition-colors tw:hover:bg-surface/30";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photos`}
      className="tw:fixed tw:inset-0 tw:z-(--tw-z-overlay) tw:flex tw:flex-col tw:bg-inverse"
    >
      <div className="tw:flex tw:items-center tw:justify-between tw:px-5 tw:py-4 tw:text-on-inverse">
        <span className="tw:text-sm tw:font-medium">
          {index + 1} / {count}
        </span>
        <button
          ref={closeBtn}
          type="button"
          onClick={onClose}
          className="tw:inline-flex tw:items-center tw:gap-2 tw:rounded-pill tw:border-0 tw:bg-surface/15 tw:px-4 tw:py-2 tw:text-sm tw:font-semibold tw:text-on-inverse tw:hover:bg-surface/30"
        >
          <i className="bi bi-x-lg" aria-hidden="true" /> Close
        </button>
      </div>
      <div className="tw:relative tw:flex tw:min-h-0 tw:flex-1 tw:items-center tw:justify-center tw:px-4 tw:pb-8 tw:md:px-20">
        <img
          src={photos[index]}
          alt={`${title}, photo ${index + 1} of ${count}`}
          className="tw:max-h-full tw:max-w-full tw:rounded-md tw:object-contain"
        />
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className={`${nav} tw:left-3 tw:md:left-6`} aria-label="Previous photo">
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => go(1)} className={`${nav} tw:right-3 tw:md:right-6`} aria-label="Next photo">
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default CarGallery;
