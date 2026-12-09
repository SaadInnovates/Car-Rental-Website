import { carsService } from "./cars.service.js";
import { reviewsService } from "../reviews/reviews.service.js";

// Public browsing endpoints. Host/admin car management lives in host.controller / admin.controller.
export const carsController = {
  async search(req, res) {
    res.json(await carsService.search(req.valid.query));
  },

  async filters(_req, res) {
    res.set("Cache-Control", "public, max-age=300");
    res.json({ data: await carsService.filters() });
  },

  async details(req, res) {
    res.json({ data: await carsService.details(req.valid.params.id) });
  },

  async availability(req, res) {
    res.json({ data: await carsService.availability(req.valid.params.id) });
  },

  async reviews(req, res) {
    res.json(await reviewsService.listForCar(req.valid.params.id, req.valid.query));
  },

  async addReview(req, res) {
    const review = await reviewsService.create(req.user, req.valid.params.id, req.valid.body);
    res.status(201).json({ data: review });
  },
};
