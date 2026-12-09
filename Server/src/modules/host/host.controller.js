import { carsService } from "../cars/cars.service.js";
import { bookingsService } from "../bookings/bookings.service.js";

// The host area: a host's own cars and the booking requests for them.
// Ownership is enforced in the services; admins pass the same checks.
export const hostController = {
  async dashboard(req, res) {
    res.json({ data: await bookingsService.hostDashboard(req.user.id) });
  },

  /* cars */
  async listCars(req, res) {
    res.json(await carsService.listForHost(req.user.id, req.valid.query));
  },
  async createCar(req, res) {
    res.status(201).json({ data: await carsService.create(req.user.id, req.valid.body) });
  },
  async getCar(req, res) {
    res.json({ data: await carsService.getManaged(req.valid.params.id, req.user) });
  },
  async updateCar(req, res) {
    res.json({ data: await carsService.update(req.valid.params.id, req.user, req.valid.body) });
  },
  async deleteCar(req, res) {
    await carsService.remove(req.valid.params.id, req.user);
    res.status(204).end();
  },
  async addImage(req, res) {
    res.status(201).json({ data: await carsService.addImage(req.valid.params.id, req.user, req.image) });
  },
  async deleteImage(req, res) {
    await carsService.removeImage(req.valid.params.id, req.valid.params.imageId, req.user);
    res.status(204).end();
  },
  async blockedDates(req, res) {
    res.json({ data: await carsService.blockedDates(req.valid.params.id, req.user) });
  },
  async blockDates(req, res) {
    res.json({ data: await carsService.blockDates(req.valid.params.id, req.user, req.valid.body) });
  },
  async unblockDate(req, res) {
    res.json({ data: await carsService.unblockDate(req.valid.params.id, req.user, req.valid.params.date) });
  },

  /* booking requests */
  async listBookings(req, res) {
    res.json(await bookingsService.listForHost(req.user.id, req.valid.query));
  },
  async approve(req, res) {
    res.json({ data: await bookingsService.approve(req.valid.params.id, req.user) });
  },
  async reject(req, res) {
    res.json({ data: await bookingsService.reject(req.valid.params.id, req.user) });
  },
  async complete(req, res) {
    res.json({ data: await bookingsService.complete(req.valid.params.id, req.user) });
  },
};
