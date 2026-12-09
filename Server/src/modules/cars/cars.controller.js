import { carsService } from "./cars.service.js";
import { reviewsService } from "../reviews/reviews.service.js";

// Public responses are the same for everyone, so browsers and a CDN in front of the API (e.g. a
// Vercel rewrite) may keep them briefly: max-age for browsers, s-maxage for shared caches, and
// stale-while-revalidate so a refresh happens in the background. Express adds an ETag, so an
// unchanged response is answered with 304. Staleness is bounded (availability: under a minute
// including stale-while-revalidate) and harmless: a booking request is always re-checked against
// the database, so stale availability can never cause a double booking.
const publicCache = (res, { browser, shared }) =>
  res.set("Cache-Control", `public, max-age=${browser}, s-maxage=${shared}, stale-while-revalidate=${shared * 2}`);

// Public browsing endpoints. Host/admin car management lives in host.controller / admin.controller.
export const carsController = {
  async search(req, res) {
    publicCache(res, { browser: 30, shared: 60 });
    res.json(await carsService.search(req.valid.query));
  },

  async filters(_req, res) {
    publicCache(res, { browser: 300, shared: 600 });
    res.json({ data: await carsService.filters() });
  },

  async details(req, res) {
    publicCache(res, { browser: 0, shared: 30 });
    res.json({ data: await carsService.details(req.valid.params.id) });
  },

  async availability(req, res) {
    publicCache(res, { browser: 0, shared: 15 });
    res.json({ data: await carsService.availability(req.valid.params.id) });
  },

  async reviews(req, res) {
    publicCache(res, { browser: 0, shared: 30 });
    res.json(await reviewsService.listForCar(req.valid.params.id, req.valid.query));
  },

  async addReview(req, res) {
    const review = await reviewsService.create(req.user, req.valid.params.id, req.valid.body);
    res.status(201).json({ data: review });
  },
};
