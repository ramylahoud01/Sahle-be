import { sendMail } from "../helpers/mailer.js";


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
