import bcrypt from "bcrypt";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { publicUser } from "../../lib/serializers.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { signAccessToken } from "../../lib/tokens.js";
import { usersRepository as repo } from "./users.repository.js";

async function getOrThrow(id) {
  const user = await repo.findById(id);
  if (!user) throw notFound("User");
  return user;
}

export const usersService = {
  async me(id) {
    return publicUser(await getOrThrow(id));
  },

  async updateProfile(id, values) {
    return publicUser(await repo.update(id, values));
  },

  async setAvatar(id, image) {
    const user = await getOrThrow(id);
    const key = storage.newKey(`avatars/${id}`, image.ext);
    await storage.put(key, image.buffer, image.mime);
    const updated = await repo.update(id, { avatar_key: key });
    await storage.remove(user.avatar_key);
    return publicUser(updated);
  },

  async removeAvatar(id) {
    const user = await getOrThrow(id);
    const updated = await repo.update(id, { avatar_key: null });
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
    if ((await repo.countUpcomingApprovedBookings(id)) > 0) {
      throw conflict("You have upcoming approved trips. Cancel them before deleting your account.", "ACCOUNT_HAS_BOOKINGS");
    }
    await this.hardDelete(id);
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
    await getOrThrow(id);
    await this.hardDelete(id);
  },

  /** Deletes the user (cascades to their cars, bookings, reviews, tickets) and their stored images. */
  async hardDelete(id) {
    const keys = await repo.storageKeys(id);
    await repo.remove(id);
    await Promise.all(keys.map((k) => storage.remove(k)));
  },
};
