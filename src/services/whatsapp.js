import fetch from "node-fetch";

const {
  WHATSAPP_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID,
} = process.env;

export async function sendWhatsAppVerificationCode({ to, name, code }) {
  if (!to) return;

  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID) {
    throw new Error("Meta WhatsApp env vars missing");
  }

  const cleanedNumber = to.replace(/[\s\-\+]/g, '');


  try {
    const payload = {
      messaging_product: "whatsapp",
      to: cleanedNumber,
      type: "template",
      template: {
        name: "hello_world", // Using Meta’s default template for testing
        language: { code: "en_US" },
      },
    };


    const res = await fetch(
      `https://graph.facebook.com/v20.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    const responseData = await res.json();

    if (!res.ok) {
      throw new Error(`WhatsApp send failed: ${JSON.stringify(responseData)}`);
    }

    if (responseData.messages && responseData.messages[0].id) {
      console.log("✓ Message sent successfully! Message ID:", responseData.messages[0].id);
    }

    return responseData;
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
    throw error;
  }
}
