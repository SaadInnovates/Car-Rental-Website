import { useState } from "react";
import { Link } from "react-router-dom";
import { adminApi } from "../../api";
import { fallbackImage, imageOr } from "../../config";
import Button from "../ui/Button";
import { Confirm, ListBody, Pager, Pill, SearchBox, Table } from "./parts";
import { td, tr } from "./styles";
import { useList } from "./useList";

const link = "tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:font-semibold tw:underline tw:underline-offset-4";

export default function CarsTab({ notify }) {
  const [search, setSearch] = useState("");
  const list = useList(adminApi.cars, { search: search.trim() || undefined });
  const [deleting, setDeleting] = useState(null);

  return (
    <>
      <div className="tw:mb-5 tw:flex tw:flex-col tw:gap-3 tw:sm:flex-row tw:sm:items-center tw:sm:justify-between">
        <SearchBox value={search} onChange={setSearch} label="Search brand, model or city" />
        <Button to="/admin/add-car">
          <i className="bi bi-plus-lg" aria-hidden="true" /> Add a car
        </Button>
      </div>

      <ListBody list={list} empty={search ? `No cars match “${search}”.` : "No cars listed yet."}>
        <Table head={["Car", "Price", "Status", "Trips", { label: "", right: true }]}>
          {list.rows.map((c) => (
            <tr key={c.id} className={tr}>
              <td className={td}>
                <div className="tw:flex tw:items-center tw:gap-3">
                  <img src={imageOr(c.image_url)} onError={fallbackImage()} alt="" className="tw:h-12 tw:w-16 tw:shrink-0 tw:rounded-sm tw:bg-surface-alt tw:object-cover" />
                  <div className="tw:min-w-0">
                    <p className="tw:m-0 tw:truncate tw:font-semibold">
                      {c.brand} {c.model}
                    </p>
                    <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{[c.year, c.car_type, c.city].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
              </td>
              <td className={`${td} tw:whitespace-nowrap`}>
                ${Number(c.price_per_day).toFixed(0)}
                <span className="tw:text-sm tw:text-text-muted"> / day</span>
              </td>
              <td className={td}>
                {c.is_available ? <Pill tone="tw:bg-success-soft tw:text-success">Listed</Pill> : <Pill>Paused</Pill>}
              </td>
              <td className={`${td} tw:text-sm tw:text-text-muted tw:whitespace-nowrap`}>
                {c.total_trips ?? 0} trip{c.total_trips === 1 ? "" : "s"}
                {c.review_count > 0 && ` · ★ ${Number(c.rating).toFixed(1)}`}
              </td>
              <td className={`${td} tw:md:text-right`}>
                <span className="tw:inline-flex tw:gap-4">
                  <Link to={`/cars/${c.id}`} className={`${link} tw:text-text`}>
                    View
                  </Link>
                  <Link to={`/admin/edit-car/${c.id}`} className={`${link} tw:text-text`}>
                    Edit
                  </Link>
                  <button type="button" onClick={() => setDeleting(c)} className={`${link} tw:text-danger`}>
                    Delete
                  </button>
                </span>
              </td>
            </tr>
          ))}
        </Table>
      </ListBody>
      <Pager list={list} />

      {deleting && (
        <Confirm
          title={`Delete the ${deleting.brand} ${deleting.model}?`}
          action="Delete car"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await adminApi.deleteCar(deleting.id);
            list.reload();
            notify(`${deleting.brand} ${deleting.model} deleted.`);
          }}
        >
          <p className="tw:m-0">It disappears from search and from its host's cars. Past trips stay on record. Cars with a confirmed trip coming up can't be deleted.</p>
        </Confirm>
      )}
    </>
  );
}
