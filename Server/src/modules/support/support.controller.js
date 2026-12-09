import { supportService } from "./support.service.js";

export const supportController = {
  async create(req, res) {
    res.status(201).json({ data: await supportService.create(req.user, req.valid.body) });
  },
  async get(req, res) {
    res.json({ data: await supportService.get(req.valid.params.id, req.user) });
  },
  async reply(req, res) {
    res.status(201).json({ data: await supportService.reply(req.valid.params.id, req.user, req.valid.body) });
  },
  async close(req, res) {
    res.json({ data: await supportService.close(req.valid.params.id, req.user) });
  },
};
