import { bookingsService } from "./bookings.service.js";
import { writeInvoicePdf } from "./invoice.pdf.js";

export const bookingsController = {
  async create(req, res) {
    res.status(201).json({ data: await bookingsService.request(req.user, req.valid.body) });
  },

  async get(req, res) {
    res.json({ data: await bookingsService.get(req.valid.params.id, req.user) });
  },

  async cancel(req, res) {
    res.json({ data: await bookingsService.cancel(req.valid.params.id, req.user) });
  },

  async pay(req, res) {
    res.status(201).json({ data: await bookingsService.pay(req.valid.params.id, req.user, req.valid.body) });
  },

  async invoice(req, res) {
    const booking = await bookingsService.invoice(req.valid.params.id, req.user);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="invoice-${booking.id}.pdf"`);
    res.setHeader("Cache-Control", "private, no-store");
    writeInvoicePdf(booking, res);
  },
};
