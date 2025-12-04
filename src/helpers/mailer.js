import nodemailer from "nodemailer";

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM_NAME,
  EMAIL_FROM_ADDR,
} = process.env;

export const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT || 465),
  secure: String(SMTP_SECURE) !== "false",
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

export async function sendMail({ to, subject, html, text }) {
  const from = `${EMAIL_FROM_NAME || "Sahli"} <${EMAIL_FROM_ADDR}>`;
  return transporter.sendMail({ from, to, subject, html, text });
}
