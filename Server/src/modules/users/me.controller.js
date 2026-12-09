import { usersService } from "./users.service.js";
import { endSession, startSession } from "../../lib/session.js";
import { bookingsService } from "../bookings/bookings.service.js";
import { supportService } from "../support/support.service.js";

export const meController = {
  async get(req, res) {
    res.json({ data: await usersService.me(req.user.id) });
  },
  async update(req, res) {
    res.json({ data: await usersService.updateProfile(req.user.id, req.valid.body) });
  },
  async remove(req, res) {
    await usersService.deleteSelf(req.user.id, req.valid.body);
    endSession(res);
    res.status(204).end();
  },
  async setAvatar(req, res) {
    res.json({ data: await usersService.setAvatar(req.user.id, req.image) });
  },
  async removeAvatar(req, res) {
    res.json({ data: await usersService.removeAvatar(req.user.id) });
  },
  async becomeHost(req, res) {
    const { user, token } = await usersService.becomeHost(req.user.id);
    startSession(res, token); // new role claim
    res.json({ data: { user } });
  },
  async bookings(req, res) {
    res.json(await bookingsService.listMine(req.user.id, req.valid.query));
  },
  async tickets(req, res) {
    res.json(await supportService.listMine(req.user.id, req.valid.query));
  },
};
