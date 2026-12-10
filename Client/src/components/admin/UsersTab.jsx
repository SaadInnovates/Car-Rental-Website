import { useState } from "react";
import { adminApi } from "../../api";
import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../../config";
import Chip from "../ui/Chip";
import { Confirm, ListBody, Pager, Pill, SearchBox, Table } from "./parts";
import { td, tr } from "./styles";
import { useList } from "./useList";

const ROLES = [
  { key: "", label: "Everyone" },
  { key: "user", label: "Renters" },
  { key: "host", label: "Hosts" },
  { key: "admin", label: "Admins" },
];
const ROLE_LABEL = { user: "Renter", host: "Host", admin: "Admin" };
const ROLE_HELP = {
  user: "Can book cars.",
  host: "Can book cars and list their own.",
  admin: "Full access to this dashboard, including every user, car and booking.",
};
const joined = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function RoleDialog({ user, onSaved, onClose }) {
  const [role, setRole] = useState(user.role);
  return (
    <Confirm
      title={`Change role · ${user.name}`}
      action="Save role"
      danger={false}
      disabled={role === user.role}
      onClose={onClose}
      onConfirm={async () => {
        await adminApi.setRole(user.id, role);
        onSaved({ ...user, role });
      }}
    >
      <fieldset className="tw:space-y-2 tw:border-0 tw:p-0">
        <legend className="tw:sr-only">Role</legend>
        {Object.keys(ROLE_LABEL).map((r) => (
          <label
            key={r}
            className="tw:flex tw:cursor-pointer tw:items-start tw:gap-3 tw:rounded-md tw:border tw:border-border tw:p-4 tw:has-checked:border-text"
          >
            <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="tw:mt-1 tw:accent-inverse" />
            <span>
              <span className="tw:block tw:font-semibold">{ROLE_LABEL[r]}</span>
              <span className="tw:block tw:text-sm tw:text-text-muted">{ROLE_HELP[r]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="tw:m-0 tw:text-sm tw:text-text-muted">They'll be signed out so the new role takes effect cleanly.</p>
    </Confirm>
  );
}

export default function UsersTab({ me, notify }) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const list = useList(adminApi.users, { search: search.trim() || undefined, role: role || undefined });
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  return (
    <>
      <div className="tw:mb-5 tw:flex tw:flex-col tw:gap-3 tw:md:flex-row tw:md:items-center tw:md:justify-between">
        <SearchBox value={search} onChange={setSearch} label="Search name or email" />
        <div className="tw:flex tw:flex-wrap tw:gap-2" role="group" aria-label="Filter by role">
          {ROLES.map((r) => (
            <Chip key={r.key} active={role === r.key} onClick={() => setRole(r.key)}>
              {r.label}
            </Chip>
          ))}
        </div>
      </div>

      <ListBody list={list} empty={search ? `No one matches “${search}”.` : "No one here yet."}>
        <Table head={["Person", "Role", "Joined", { label: "", right: true }]}>
          {list.rows.map((u) => {
            const self = u.id === me.id;
            return (
              <tr key={u.id} className={tr}>
                <td className={td}>
                  <div className="tw:flex tw:items-center tw:gap-3">
                    <img src={imageOr(u.profile_image, DEFAULT_AVATAR)} onError={fallbackImage(DEFAULT_AVATAR)} alt="" className="tw:size-10 tw:shrink-0 tw:rounded-pill tw:object-cover" />
                    <div className="tw:min-w-0">
                      <p className="tw:m-0 tw:truncate tw:font-semibold">
                        {u.name} {self && <span className="tw:font-normal tw:text-text-muted">(you)</span>}
                      </p>
                      <p className="tw:m-0 tw:truncate tw:text-sm tw:text-text-muted">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className={td}>
                  <span className="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
                    <Pill tone={u.role === "admin" ? "tw:bg-inverse tw:text-on-inverse" : u.role === "host" ? "tw:bg-primary-soft tw:text-text" : undefined}>{ROLE_LABEL[u.role]}</Pill>
                    {!u.is_verified && <Pill tone="tw:bg-warning-soft tw:text-warning">Email not verified</Pill>}
                  </span>
                </td>
                <td className={`${td} tw:text-sm tw:text-text-muted tw:whitespace-nowrap`}>
                  <span className="tw:md:hidden">Joined </span>
                  {joined(u.created_at)}
                </td>
                <td className={`${td} tw:md:text-right`}>
                  {self ? (
                    <span className="tw:text-sm tw:text-text-muted">Manage yourself from Account</span>
                  ) : (
                    <span className="tw:inline-flex tw:gap-4">
                      <button type="button" onClick={() => setEditing(u)} className="tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:font-semibold tw:text-text tw:underline tw:underline-offset-4">
                        Change role
                      </button>
                      <button type="button" onClick={() => setDeleting(u)} className="tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:font-semibold tw:text-danger tw:underline tw:underline-offset-4">
                        Delete
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
      </ListBody>
      <Pager list={list} />

      {editing && (
        <RoleDialog
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={(u) => {
            list.patch((rows) => rows.map((r) => (r.id === u.id ? u : r)));
            notify(`${u.name} is now ${ROLE_LABEL[u.role] === "Admin" ? "an admin" : `a ${ROLE_LABEL[u.role].toLowerCase()}`}.`);
          }}
        />
      )}
      {deleting && (
        <Confirm
          title={`Delete ${deleting.name}?`}
          action="Delete account"
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await adminApi.deleteUser(deleting.id);
            list.reload();
            notify(`${deleting.name}'s account was deleted.`);
          }}
        >
          <p className="tw:m-0">
            Their personal details are erased, they're signed out, their cars are removed and their open requests are cancelled. Past bookings, payments and
            reviews stay, shown as “Deleted user”. Accounts with a confirmed trip coming up can't be deleted until it's cancelled.
          </p>
        </Confirm>
      )}
    </>
  );
}
