import { cache } from "../../lib/cache.js";
import { usersService } from "../users/users.service.js";
import { carsService } from "../cars/cars.service.js";
import { bookingsService } from "../bookings/bookings.service.js";
import { supportService } from "../support/support.service.js";
import { adminRepository } from "./admin.repository.js";

export const adminController = {
  async stats(_req, res) {
    // Whole-table aggregates: recomputed at most every 30 s, however many admins are looking.
    const data = await cache.wrap("admin:stats", 30, async () => {
      const [stats, tickets] = await Promise.all([adminRepository.stats(), supportService.countByStatus()]);
      return { ...stats, tickets };
    });
    res.json({ data });
  },

  async listUsers(req, res) {
    res.json(await usersService.list(req.valid.query));
  },
  async updateUser(req, res) {
    res.json({ data: await usersService.changeRole(req.valid.params.id, req.valid.body.role, req.user) });
  },
  async deleteUser(req, res) {
    await usersService.adminDelete(req.valid.params.id, req.user);
    res.status(204).end();
  },

  async listCars(req, res) {
    res.json(await carsService.listAll(req.valid.query));
  },
  async deleteCar(req, res) {
    await carsService.remove(req.valid.params.id, req.user);
    res.status(204).end();
  },

  async listBookings(req, res) {
    res.json(await bookingsService.listAll(req.valid.query));
  },
  async cancelBooking(req, res) {
    res.json({ data: await bookingsService.cancel(req.valid.params.id, req.user) });
  },

  async listTickets(req, res) {
    res.json(await supportService.listAll(req.valid.query));
  },
};
