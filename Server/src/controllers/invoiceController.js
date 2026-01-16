import PDFDocument from "pdfkit";
import { getBookingInvoiceById } from "../models/invoiceModel.js";

const getBookingInvoice = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const userId = req.user.id;

    const invoice = await getBookingInvoiceById(bookingId, userId);
    if (!invoice) {
      return res
        .status(404)
        .json({ message: "Booking not found or not authorized" });
    }

    // Calculate additional fields
    const start = new Date(invoice.start_date);
    const end = new Date(invoice.end_date);
    const duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    const subtotal = duration * Number(invoice.price_per_day || 0);
    const service_fee = 0; // optional
    const tax_rate = 8; // example
    const tax = (subtotal + service_fee) * (tax_rate / 100);
    const total_amount = subtotal + service_fee + tax;

    // Check if client requested PDF
    if (req.query.format === "pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename=invoice-${bookingId}.pdf`
      );

      const doc = new PDFDocument({ margin: 40 });
      doc.pipe(res);

      doc.fontSize(20).text("Booking Invoice", { align: "center" });
      doc.moveDown();

      doc.fontSize(14).text(`Booking ID: ${invoice.id}`);
      doc.text(`User: ${invoice.user_name}`);
      doc.text(`Car: ${invoice.brand} ${invoice.model}`);
      doc.text(`City: ${invoice.city}`);
      doc.text(`Start Date: ${start.toLocaleDateString()}`);
      doc.text(`End Date: ${end.toLocaleDateString()}`);
      doc.text(`Duration: ${duration} day(s)`);
      doc.moveDown();

      doc.text(`Price per Day: $${invoice.price_per_day}`);
      doc.text(`Subtotal: $${subtotal.toFixed(2)}`);
      doc.text(`Service Fee: $${service_fee.toFixed(2)}`);
      doc.text(`Tax (${tax_rate}%): $${tax.toFixed(2)}`);
      doc.text(`Total Amount: $${total_amount.toFixed(2)}`, {
        underline: true,
      });

      doc.end();
    } else {
      // Return JSON if PDF not requested
      res.json({
        ...invoice,
        duration,
        subtotal,
        service_fee,
        tax_rate,
        tax,
        total_amount,
      });
    }
  } catch (err) {
    console.error("INVOICE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export { getBookingInvoice };
