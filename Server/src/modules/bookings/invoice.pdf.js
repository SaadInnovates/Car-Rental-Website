import PDFDocument from "pdfkit";

const money = (v) => `$${Number(v).toFixed(2)}`;

/** Streams an invoice PDF for a serialized booking into a writable (the HTTP response). */
export function writeInvoicePdf(booking, out) {
  const doc = new PDFDocument({ margin: 50, size: "A4", info: { Title: `Invoice #${booking.id}` } });
  doc.pipe(out);

  doc.fontSize(22).text("AutoInnovates", { continued: false });
  doc.fontSize(10).fillColor("#6b7280").text("Car rental invoice").fillColor("black");
  doc.moveDown(1.5);

  doc.fontSize(12);
  const row = (k, v) => doc.font("Helvetica-Bold").text(`${k}: `, { continued: true }).font("Helvetica").text(String(v));
  row("Invoice", `#${booking.id}`);
  row("Issued", new Date().toISOString().slice(0, 10));
  row("Status", booking.status);
  doc.moveDown();
  row("Renter", `${booking.renter_name} <${booking.renter_email}>`);
  row("Host", booking.host_name);
  row("Car", `${booking.brand} ${booking.model} (${booking.year}), ${booking.city}`);
  row("Rental period", `${booking.start_date} to ${booking.end_date} (${booking.days} day${booking.days === 1 ? "" : "s"})`);
  doc.moveDown();
  row("Price per day", money(booking.price_per_day));
  row("Total", money(booking.total_price));
  row("Payment", booking.payment_method ? `${booking.payment_method.replaceAll("_", " ")} (${booking.payment_status})` : "not chosen yet");

  doc.end();
}
