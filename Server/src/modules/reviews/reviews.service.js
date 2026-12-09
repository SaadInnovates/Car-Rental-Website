import { forbidden, notFound } from "../../lib/errors.js";
import { storage } from "../../lib/storage.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { carsRepository } from "../cars/cars.repository.js";
import { reviewsRepository as repo } from "./reviews.repository.js";

const serialize = ({ user_avatar_key, ...r }) => ({ ...r, user_profile_image: storage.publicUrl(user_avatar_key) });

async function ownReview(id, actor, { allowAdmin = false } = {}) {
  const review = await repo.findById(id);
  if (!review) throw notFound("Review");
  if (review.user_id !== actor.id && !(allowAdmin && actor.role === "admin")) throw forbidden("This review isn't yours");
  return review;
}

export const reviewsService = {
  async listForCar(carId, { page, limit }) {
    const { rows, total } = await repo.listForCar(carId, { limit, offset: toOffset({ page, limit }) });
    return { data: rows.map(serialize), meta: pageMeta({ page, limit }, total) };
  },

  async create(actor, carId, { rating, comment }) {
    const car = await carsRepository.findById(carId);
    if (!car) throw notFound("Car");
    if (car.host_id === actor.id) throw forbidden("You can't review your own car", "OWN_CAR");
    if (!(await repo.hasCompletedTrip(actor.id, carId))) {
      throw forbidden("You can review a car after you've completed a trip with it", "NO_COMPLETED_TRIP");
    }
    // Unique (user_id, car_id) → 409 ALREADY_REVIEWED via the error handler.
    return repo.create({ user_id: actor.id, car_id: carId, rating, comment });
  },

  async update(id, actor, values) {
    await ownReview(id, actor);
    return repo.update(id, values);
  },

  async remove(id, actor) {
    await ownReview(id, actor, { allowAdmin: true });
    await repo.remove(id);
  },
};
