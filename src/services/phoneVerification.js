import { sendWhatsAppVerificationCode } from "./whatsapp.js";

export async function sendCodeWhatsApp({ to, name, code }) {
  if (!to) return;
  
  // Clean the phone number - remove all non-digits
  const digits = String(to).replace(/\D/g, "");
  
  // Use the template with variables instead of free-form text
  return sendWhatsAppVerificationCode({ 
    to: digits, 
    name: name || "there", // Default to "there" if no name provided
    code: code 
  });
}