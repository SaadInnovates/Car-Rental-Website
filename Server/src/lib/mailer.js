import nodemailer from "nodemailer";
import { waitUntil } from "@vercel/functions";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

const transport =
  env.MAIL_DRIVER === "smtp"
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

/** In the "log" driver (dev/test) mails are logged instead of sent. */
export const sentMail = []; // inspected by tests

export async function sendMail({ to, subject, html, text }) {
  if (!transport) {
    sentMail.push({ to, subject, html, text });
    logger.info({ to, subject, text }, "mail (log driver)");
    return;
  }
  await transport.sendMail({ from: env.MAIL_FROM, to, subject, html, text });
}

/**
 * Fire-and-forget for mails that must not fail the request (notifications). On Vercel the function
 * may be frozen once the response is sent, so the send is registered with waitUntil(), which keeps
 * it alive until the mail is out. Elsewhere waitUntil() does nothing and the promise runs as usual.
 */
export function sendMailInBackground(message) {
  waitUntil(sendMail(message).catch((err) => logger.error({ err, to: message.to, subject: message.subject }, "mail failed")));
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const layout = (body) => `
  <div style="font-family:system-ui,sans-serif;max-width:560px;margin:auto;color:#1f2937">
    ${body}
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0"/>
    <p style="font-size:12px;color:#6b7280">© AutoInnovates</p>
  </div>`;

export const templates = {
  verifyEmail: (link) => ({
    subject: "Verify your email address",
    html: layout(`<h2>Confirm your email</h2>
      <p>Thanks for signing up. Confirm your address to start booking:</p>
      <p><a href="${escapeHtml(link)}">Verify my email</a></p>
      <p>This link expires in 24 hours.</p>`),
    text: `Verify your email: ${link}\nThis link expires in 24 hours.`,
  }),

  resetPassword: (link) => ({
    subject: "Reset your password",
    html: layout(`<h2>Reset your password</h2>
      <p>Use the link below to choose a new password. If you didn't ask for this, ignore this email.</p>
      <p><a href="${escapeHtml(link)}">Choose a new password</a></p>
      <p>This link expires in 1 hour and works once.</p>`),
    text: `Reset your password: ${link}\nThis link expires in 1 hour and works once.`,
  }),

  ticketCreated: ({ ticket, user, link }) => ({
    subject: `New support ticket #${ticket.id}: ${ticket.subject}`,
    html: layout(`<h2>New support ticket #${ticket.id}</h2>
      <p><strong>From:</strong> ${escapeHtml(user.name)} &lt;${escapeHtml(user.email)}&gt;</p>
      <p><strong>Subject:</strong> ${escapeHtml(ticket.subject)}</p>
      <p style="white-space:pre-wrap">${escapeHtml(ticket.message)}</p>
      <p><a href="${escapeHtml(link)}">Open in the admin dashboard</a> (sign-in required)</p>`),
    text: `New ticket #${ticket.id} from ${user.name} <${user.email}>\n${ticket.subject}\n\n${ticket.message}\n\n${link}`,
  }),

  ticketReply: ({ ticket, message, link }) => ({
    subject: `Re: ${ticket.subject}`,
    html: layout(`<h2>Support replied to your ticket</h2>
      <p><strong>${escapeHtml(ticket.subject)}</strong></p>
      <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      <p><a href="${escapeHtml(link)}">View the conversation</a></p>`),
    text: `Support replied to "${ticket.subject}":\n\n${message}\n\n${link}`,
  }),
};
