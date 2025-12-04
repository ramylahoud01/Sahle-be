import { sendMail } from "../helpers/mailer.js";

const FRONTEND_URL =
  process.env.FRONTEND_URL || "https://sahli-demo.vercel.app";

export async function sendCodeEmail({ to, name, code }) {
  if (!to) return;
  const subject = "Your Sahli verification code";
  const html = `
    <div style="font-family:system-ui,-apple-system,Roboto,Arial;line-height:1.5;color:#111">
      <h3>Verify your email</h3>
      <p>Hi ${name || ""},</p>
      <p>Your Sahli verification code is:</p>
      <p style="font-size:22px;font-weight:700;letter-spacing:4px">${code}</p>
      <p>This code will expire in 1 minute.</p>
      <p>If you didn't request this, you can ignore this email.</p>
    </div>`;
  const text = `Your Sahli verification code is: ${code}\nExpires in 1 minute.`;
  return sendMail({ to, subject, html, text });
}

export async function sendShopCreatedEmail({ to, name, shopName, shopId }) {
  if (!to || !shopId) return;

  const shopUrl = `${FRONTEND_URL}/shop/${shopId}`;
  const subject = "Your Sahli shop is live";

  const html = `
    <div style="font-family:system-ui,-apple-system,Roboto,Arial;line-height:1.5;color:#111">
      <h3>Your shop is live 🎉</h3>
      <p>Hi ${name || ""},</p>
      <p>Your shop <strong>${shopName}</strong> has been created successfully.</p>
      <p>You can share and visit it using this link:</p>
      <p><a href="${shopUrl}" style="color:#2563eb;text-decoration:none;">${shopUrl}</a></p>
      <p>Thank you for using Sahli.</p>
    </div>
  `;

  const text = `Your shop "${shopName}" has been created.\nShop URL: ${shopUrl}`;

  return sendMail({ to, subject, html, text });
}
