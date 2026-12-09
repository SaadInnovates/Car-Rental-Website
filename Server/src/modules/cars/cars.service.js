import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { cache, keyOf, tags } from "../../lib/cache.js";
import { processCarImage } from "../../lib/images.js";
import { carImage, carSummary } from "../../lib/serializers.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { daysBetween, todayIso } from "../../lib/sql.js";
import { carsRepository as repo } from "./cars.repository.js";

const MAX_IMAGES_PER_CAR = 10;
const MAX_BLOCK_DAYS = 366;

// Public reads are cached; every write below invalidates what it changes.
const TTL = { search: 60, filters: 600, details: 300, availability: 300 };

/** Call after any change to a car that the public can see. */
export const carChanged = (carId) => cache.invalidate(tags.carList, carId && tags.car(carId));

/** Loads a car the actor may manage (its host, or any admin). */
async function ownedCar(carId, actor) {
  const car = await repo.findById(carId);
  if (!car) throw notFound("Car");
  if (actor.role !== "admin" && car.host_id !== actor.id) throw forbidden("This car isn't yours");
  return car;
}

export const carsService = {
  ownedCar,

  search(query) {
    return cache.wrap(
      `cars:search:${keyOf(query)}`,
      TTL.search,
      async () => {
        const { page, limit, brand, ...filters } = query;
        const { rows, total } = await repo.search(
          { ...filters, brands: brand ? brand.split(",").map((b) => b.trim()).filter(Boolean) : undefined },
          { limit, offset: toOffset({ page, limit }) }
        );
        return { data: rows.map(carSummary), meta: pageMeta({ page, limit }, total) };
      },
      { tags: [tags.carList] }
    );
  },

  filters: () => cache.wrap("cars:filters", TTL.filters, () => repo.distinctFilters(), { tags: [tags.carList] }),

  details(carId) {
    return cache.wrap(
      `car:${carId}:details`,
      TTL.details,
      async () => {
        const row = await repo.findDetails(carId);
        if (!row) throw notFound("Car");
        const { host_name, host_avatar_key, host_since, ...car } = row;
        const images = await repo.images(carId);
        return {
          ...carSummary(car),
          images: images.map(carImage),
          features: { seats: car.seats, transmission: car.transmission, fuel_type: car.fuel_type, ...car.features_json },
          host: { id: car.host_id, name: host_name, profile_image: storage.publicUrl(host_avatar_key), host_since },
        };
      },
      { tags: [tags.car(carId)] }
    );
  },

  availability(carId) {
    const from = todayIso();
    return cache.wrap(
      `car:${carId}:availability:${from}`,
      TTL.availability,
      async () => {
        if (!(await repo.findById(carId))) throw notFound("Car");
        const [blocked_dates, booked_ranges] = await Promise.all([
          repo.blockedDates(carId, from),
          repo.bookedRanges(carId, from),
        ]);
        return { blocked_dates, booked_ranges };
      },
      { tags: [tags.car(carId)] }
    );
  },

  /* ---------- host / admin management ---------- */

  async listForHost(hostId, { page, limit, search }) {
    const { rows, total } = await repo.search(
      { hostId, includeUnavailable: true, search, sort: "newest" },
      { limit, offset: toOffset({ page, limit }) }
    );
    return { data: rows.map(carSummary), meta: pageMeta({ page, limit }, total) };
  },

  async listAll({ page, limit, search }) {
    const { rows, total } = await repo.search(
      { includeUnavailable: true, search, sort: "newest" },
      { limit, offset: toOffset({ page, limit }) }
    );
    return { data: rows.map(carSummary), meta: pageMeta({ page, limit }, total) };
  },

  async getManaged(carId, actor) {
    const car = await ownedCar(carId, actor);
    const images = await repo.images(carId);
    return { ...car, images: images.map(carImage) };
  },

  async create(hostId, values) {
    const car = await repo.create({ ...values, host_id: hostId });
    await carChanged();
    return car;
  },

  async update(carId, actor, values) {
    await ownedCar(carId, actor);
    const car = await repo.update(carId, values);
    await carChanged(carId);
    return car;
  },

  /**
   * Removes the listing (soft delete: past bookings keep their car and photos). Not allowed while
   * the car has upcoming approved trips, for hosts and admins alike: cancel those first.
   */
  async remove(carId, actor) {
    await ownedCar(carId, actor);
    if ((await repo.countUpcomingApproved(carId)) > 0) {
      throw conflict("This car has upcoming approved bookings. Cancel them or pause the listing instead.", "CAR_HAS_BOOKINGS");
    }
    await repo.softRemove(carId);
    await carChanged(carId);
  },

  async addImage(carId, actor, upload) {
    await ownedCar(carId, actor);
    const n = await repo.countImages(carId);
    if (n >= MAX_IMAGES_PER_CAR) throw badRequest(`A car can have at most ${MAX_IMAGES_PER_CAR} images`, "TOO_MANY_IMAGES");

    const { full, thumb } = await processCarImage(upload.buffer);
    const storageKey = storage.newKey(`cars/${carId}`, full.ext);
    const thumbKey = storageKey.replace(/\.webp$/, "-480.webp");
    await Promise.all([storage.put(storageKey, full.buffer, full.mime), storage.put(thumbKey, thumb.buffer, thumb.mime)]);
    try {
      const image = carImage(await repo.addImage(carId, { storageKey, thumbKey }, n));
      await carChanged(carId);
      return image;
    } catch (err) {
      await Promise.all([storage.remove(storageKey), storage.remove(thumbKey)]); // no orphans if the DB write fails
      throw err;
    }
  },

  async removeImage(carId, imageId, actor) {
    await ownedCar(carId, actor);
    const img = await repo.findImage(carId, imageId);
    if (!img) throw notFound("Image");
    await repo.removeImage(imageId);
    await carChanged(carId);
    await Promise.all([storage.remove(img.storage_key), storage.remove(img.thumb_key)]);
  },

  async blockedDates(carId, actor) {
    await ownedCar(carId, actor);
    return repo.blockedDates(carId, todayIso());
  },

  async blockDates(carId, actor, { start_date, end_date }) {
    await ownedCar(carId, actor);
    if (end_date < start_date) throw badRequest("End date must be on or after the start date");
    if (start_date < todayIso()) throw badRequest("You can't block dates in the past");
    if (daysBetween(start_date, end_date) > MAX_BLOCK_DAYS) throw badRequest("You can block at most one year at a time");
    if (await repo.hasApprovedBookingBetween(carId, start_date, end_date)) {
      throw conflict("Some of these dates already have an approved booking", "BOOKING_CONFLICT");
    }
    await repo.blockRange(carId, start_date, end_date);
    await carChanged(carId);
    return repo.blockedDates(carId, todayIso());
  },

  async unblockDate(carId, actor, date) {
    await ownedCar(carId, actor);
    if (!(await repo.unblock(carId, date))) throw notFound("Blocked date");
    await carChanged(carId);
    return repo.blockedDates(carId, todayIso());
  },
};
