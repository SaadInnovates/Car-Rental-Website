import bcrypt from "bcrypt";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { publicUser } from "../../lib/serializers.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { signAccessToken } from "../../lib/tokens.js";
import { processAvatar } from "../../lib/images.js";
import { cache, tags } from "../../lib/cache.js";
import { db } from "../../db/client.js";
import { carsRepository } from "../cars/cars.repository.js";
import { usersRepository as repo } from "./users.repository.js";

/** A host's name and photo appear on their cars' public pages: drop those cached pages. */
async function hostProfileChanged(user) {
  if (user.role === "user") return;
  const ids = await carsRepository.idsForHost(user.id);
  if (ids.length) await cache.invalidate(...ids.map(tags.car));
}

async function getOrThrow(id) {
  const user = await repo.findById(id);
  if (!user || user.deleted_at) throw notFound("User");
  return user;
}

export const usersService = {
  async me(id) {
    return publicUser(await getOrThrow(id));
  },

  async updateProfile(id, values) {
    const updated = await repo.update(id, values);
    await hostProfileChanged(updated);
    return publicUser(updated);
  },

  async setAvatar(id, upload) {
    const user = await getOrThrow(id);
    const image = await processAvatar(upload.buffer);
    const key = storage.newKey(`avatars/${id}`, image.ext);
    await storage.put(key, image.buffer, image.mime);
    const updated = await repo.update(id, { avatar_key: key });
    await hostProfileChanged(updated);
    await storage.remove(user.avatar_key);
    return publicUser(updated);
  },

  async removeAvatar(id) {
    const user = await getOrThrow(id);
    const updated = await repo.update(id, { avatar_key: null });
    await hostProfileChanged(updated);
    await storage.remove(user.avatar_key);
    return publicUser(updated);
  },

  /** Returns a fresh token too, since the role claim changed. */
  async becomeHost(id) {
    const user = await getOrThrow(id);
    if (user.role !== "user") throw conflict("You're already a host", "ALREADY_HOST");
    const updated = await repo.update(id, { role: "host" });
    return { user: publicUser(updated), token: signAccessToken(updated) };
  },

  /** Self-service delete: needs the password and no upcoming approved trips (as renter or host). */
  async deleteSelf(id, { password }) {
    const user = await getOrThrow(id);
    if (!(await bcrypt.compare(password, user.password_hash))) {
      throw badRequest("Password is incorrect", "INVALID_PASSWORD");
    }
    await this.softDelete(user);
  },

  /* ---------- admin ---------- */

  async list({ page, limit, search, role }) {
    const { rows, total } = await repo.list({ search, role, limit, offset: toOffset({ page, limit }) });
    return { data: rows.map(publicUser), meta: pageMeta({ page, limit }, total) };
  },

  async changeRole(id, role, actor) {
    if (id === actor.id) throw forbidden("You can't change your own role", "SELF_ACTION");
    await getOrThrow(id);
    const updated = await repo.update(id, { role });
    await repo.bumpTokenVersion(id); // sign them out so the new role applies cleanly
    return publicUser(updated);
  },

  async adminDelete(id, actor) {
    if (id === actor.id) throw forbidden("You can't delete your own account here", "SELF_ACTION");
    await this.softDelete(await getOrThrow(id));
  },

  /**
   * Deletes an account without losing anyone's history: personal data is erased, sessions are
   * revoked, the user's listings are removed and their open requests cancelled, while past bookings,
   * payments and reviews stay (shown as "Deleted user"). Blocked while approved trips are upcoming,
   * as renter or as host: those must be cancelled first so nobody is left without a car or a renter.
   */
  async softDelete(user) {
    if (user.deleted_at) throw notFound("User");
    if ((await repo.countUpcomingApprovedBookings(user.id)) > 0) {
      throw conflict("There are upcoming approved trips. Cancel them before deleting the account.", "ACCOUNT_HAS_BOOKINGS");
    }
    const carIds = await db.transaction(async (tx) => {
      const ids = await carsRepository.idsForHost(user.id, tx);
      for (const carId of ids) await carsRepository.softRemove(carId, tx);
      await repo.anonymise(user.id, tx);
      return ids;
    });
    // Again after commit: a request racing the transaction could have re-cached the old row.
    await cache.invalidate(tags.user(user.id), tags.carList, ...carIds.map(tags.car));
    await storage.remove(user.avatar_key);
  },
};
