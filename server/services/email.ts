import nodemailer from "nodemailer";
import { env } from "../config/env.js";

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

const transporter =
  env.SMTP_USER && env.SMTP_PASS
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
      })
    : null;

async function safeSendMail(options: nodemailer.SendMailOptions): Promise<boolean> {
  if (!transporter) {
    console.warn("[EMAIL] SMTP credentials not configured; skipping email.");
    return false;
  }
  try {
    await transporter.sendMail({
      from: `"Sri Vinayaga Rings" <${env.SMTP_USER}>`,
      ...options,
    });
    return true;
  } catch (err) {
    console.error("[EMAIL] Failed to send email:", err instanceof Error ? err.message : err);
    return false;
  }
}

export interface EmailOrderSummary {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  notes: string | null;
}

export interface EmailOrderItem {
  product_name: string;
  size_label: string;
  unit_name: string;
  price_unit?: string;
  unit_price: number;
  quantity: number;
}

function renderOrderItemsHtml(items: EmailOrderItem[]): string {
  return items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;">${escapeHtml(item.product_name)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;">${escapeHtml(item.size_label)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;">${escapeHtml(item.quantity)} × ${escapeHtml(item.unit_name)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:right;">${escapeHtml(formatInr(item.unit_price))} + GST / ${escapeHtml(item.price_unit || "Kg")}</td>
      </tr>`
    )
    .join("");
}

export async function sendOrderCreatedEmails(
  order: EmailOrderSummary,
  items: EmailOrderItem[]
): Promise<void> {
  const addressStr = [order.address_line1, order.address_line2, order.city, order.state, order.pincode]
    .filter(Boolean)
    .join(", ");

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#222;">
      <div style="background:#f4711f;color:#fff;padding:20px 24px;border-radius:8px 8px 0 0;">
        <h2 style="margin:0;">Sri Vinayaga Rings</h2>
        <p style="margin:4px 0 0;opacity:0.9;">Order Received — #${escapeHtml(order.order_number)}</p>
      </div>
      <div style="border:1px solid #e5e5e5;border-top:none;padding:24px;border-radius:0 0 8px 8px;">
        <p><strong>Customer:</strong> ${escapeHtml(order.customer_name)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(order.customer_phone)}</p>
        ${order.customer_email ? `<p><strong>Email:</strong> ${escapeHtml(order.customer_email)}</p>` : ""}
        <p><strong>Area / City:</strong> ${escapeHtml(addressStr)}</p>
        ${order.notes ? `<p><strong>Notes:</strong> ${escapeHtml(order.notes)}</p>` : ""}
        <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:14px;">
          <thead>
            <tr style="background:#f9f5f2;text-align:left;">
              <th style="padding:8px 10px;">Product</th>
              <th style="padding:8px 10px;">Size</th>
              <th style="padding:8px 10px;">Qty / Unit</th>
              <th style="padding:8px 10px;text-align:right;">Listed Rate</th>
            </tr>
          </thead>
          <tbody>${renderOrderItemsHtml(items)}</tbody>
        </table>
      </div>
    </div>
  `;

  if (env.ADMIN_NOTIFY_EMAIL) {
    await safeSendMail({
      to: env.ADMIN_NOTIFY_EMAIL,
      subject: `[SVR New Order #${order.order_number}] ${order.customer_name} (${items.length} item${items.length === 1 ? "" : "s"})`,
      html: htmlBody,
    });
  }

  if (order.customer_email) {
    await safeSendMail({
      to: order.customer_email,
      subject: `Your Sri Vinayaga Rings Order #${order.order_number}`,
      html: htmlBody,
    });
  }
}

export async function sendContactNotificationEmail(contact: {
  name: string;
  phone: string;
  email: string | null;
  subject: string | null;
  message: string;
}): Promise<void> {
  if (!env.ADMIN_NOTIFY_EMAIL) return;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#222;">
      <div style="background:#f4711f;color:#fff;padding:16px 24px;border-radius:8px 8px 0 0;">
        <h2 style="margin:0;">New Website Contact Inquiry</h2>
      </div>
      <div style="border:1px solid #e5e5e5;border-top:none;padding:24px;border-radius:0 0 8px 8px;">
        <p><strong>Name:</strong> ${escapeHtml(contact.name)}</p>
        <p><strong>Phone:</strong> ${escapeHtml(contact.phone)}</p>
        ${contact.email ? `<p><strong>Email:</strong> ${escapeHtml(contact.email)}</p>` : ""}
        ${contact.subject ? `<p><strong>Subject:</strong> ${escapeHtml(contact.subject)}</p>` : ""}
        <p><strong>Message:</strong></p>
        <div style="background:#f8f8f8;padding:12px;border-radius:6px;white-space:pre-wrap;">${escapeHtml(contact.message)}</div>
      </div>
    </div>
  `;

  await safeSendMail({
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `[SVR Inquiry] ${contact.name} (${contact.phone})`,
    html,
  });
}
