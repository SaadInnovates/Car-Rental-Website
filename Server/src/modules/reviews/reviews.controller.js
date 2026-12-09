import { reviewsService } from "./reviews.service.js";

export const reviewsController = {
  async update(req, res) {
    res.json({ data: await reviewsService.update(req.valid.params.id, req.user, req.valid.body) });
  },

  async remove(req, res) {
    await reviewsService.remove(req.valid.params.id, req.user);
    res.status(204).end();
  },
};
