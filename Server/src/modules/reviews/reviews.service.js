import { forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { cache, tags } from "../../lib/cache.js";
import { carsRepository } from "../cars/cars.repository.js";
import { carChanged } from "../cars/cars.service.js";
import { reviewsRepository as repo } from "./reviews.repository.js";

const serialize = ({ user_avatar_key, ...r }) => ({ ...r, user_profile_image: storage.publicUrl(user_avatar_key) });

async function ownReview(id, actor, { allowAdmin = false } = {}) {
  const review = await repo.findById(id);
  if (!review) throw notFound("Review");
  if (review.user_id !== actor.id && !(allowAdmin && actor.role === "admin")) throw forbidden("This review isn't yours");
  return review;
}

export const reviewsService = {
  listForCar(carId, { page, limit }) {
    return cache.wrap(
      `car:${carId}:reviews:${page}:${limit}`,
      300,
      async () => {
        const { rows, total } = await repo.listForCar(carId, { limit, offset: toOffset({ page, limit }) });
        return { data: rows.map(serialize), meta: pageMeta({ page, limit }, total) };
      },
      { tags: [tags.car(carId)] }
    );
  },

  async create(actor, carId, { rating, comment }) {
    const car = await carsRepository.findById(carId);
    if (!car) throw notFound("Car");
    if (car.host_id === actor.id) throw forbidden("You can't review your own car", "OWN_CAR");
    if (!(await repo.hasCompletedTrip(actor.id, carId))) {
      throw forbidden("You can review a car after you've completed a trip with it", "NO_COMPLETED_TRIP");
    }
    // Unique (user_id, car_id) → 409 ALREADY_REVIEWED via the error handler.
    const review = await repo.create({ user_id: actor.id, car_id: carId, rating, comment });
    await carChanged(carId); // rating and review count show on cards and the details page
    return review;
  },

  async update(id, actor, values) {
    const { car_id } = await ownReview(id, actor);
    const review = await repo.update(id, values);
    await carChanged(car_id);
    return review;
  },

  async remove(id, actor) {
    const { car_id } = await ownReview(id, actor, { allowAdmin: true });
    await repo.remove(id);
    await carChanged(car_id);
  },
};
