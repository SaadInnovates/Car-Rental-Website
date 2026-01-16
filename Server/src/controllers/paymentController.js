import {
  createPayment,
  getPaymentByBookingId,
} from "../models/paymentModel.js";
import { getBookingsByUserId } from "../models/bookingModel.js";
import PDFDocument from "pdfkit";

// Make a payment (COD/mock)
const makePayment = async (req, res) => {
  try {
    const { booking_id, payment_method } = req.body;

    // Fetch booking info
    const bookings = await getBookingsByUserId(req.user.id);
    const booking = bookings.find((b) => b.id == booking_id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const payment = await createPayment(
      booking_id,
      booking.total_price,
      payment_method
    );
    res.json(payment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Download invoice PDF
const downloadInvoice = async (req, res) => {
  try {
    const { booking_id } = req.params;

    // Fetch booking info
    const bookings = await getBookingsByUserId(req.user.id);
    const booking = bookings.find((b) => b.id == booking_id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });

    const payment = await getPaymentByBookingId(booking_id);

    // Generate PDF
    const doc = new PDFDocument();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=invoice_${booking_id}.pdf`
    );

    doc.text(`Invoice for Booking #${booking.id}`, { align: "center" });
    doc.moveDown();
    doc.text(`Car: ${booking.brand} ${booking.model}`);
    doc.text(`Rental Period: ${booking.start_date} to ${booking.end_date}`);
    doc.text(`Price per day: $${booking.price_per_day}`);
    doc.text(`Total Price: $${booking.total_price}`);
    doc.text(`Payment Method: ${payment.payment_method}`);
    doc.text(`Payment Status: ${payment.payment_status}`);
    doc.end();

    doc.pipe(res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export { makePayment, downloadInvoice };
