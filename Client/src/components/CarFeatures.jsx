import { useState } from "react";
import { activeFeatures } from "../utils/car";

const VISIBLE = 8;

/** Two-column list of what the car offers. Renders nothing when the host ticked no features. */
const CarFeatures = ({ features }) => {
  const [all, setAll] = useState(false);
  const list = activeFeatures(features);
  if (list.length === 0) return null;
  const shown = all ? list : list.slice(0, VISIBLE);

  return (
    <>
      <ul className="tw:m-0 tw:grid tw:list-none tw:gap-x-8 tw:gap-y-3.5 tw:p-0 tw:sm:grid-cols-2">
        {shown.map((f) => (
          <li key={f.key} className="tw:flex tw:items-center tw:gap-3.5">
            <i className={`bi ${f.icon} tw:w-5 tw:text-center tw:text-lg tw:text-text-muted`} aria-hidden="true" />
            {f.label}
          </li>
        ))}
      </ul>
      {list.length > VISIBLE && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="tw:mt-5 tw:border-0 tw:bg-transparent tw:p-0 tw:font-semibold tw:text-text tw:underline tw:underline-offset-4"
        >
          {all ? "Show fewer" : `Show all ${list.length} features`}
        </button>
      )}
    </>
  );
};

export default CarFeatures;
