// src/helpers/oauth.js
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Verify provider token and normalize profile
 * @param {Object} input
 * @param {'google'|'facebook'|'apple'} input.provider
 * @param {string} input.token
 * @returns {{provider:string, providerId:string, email?:string, emailVerified?:boolean, name?:string}}
 */
export async function verifyOAuth({ provider, token }) {
  if (provider === "google") {
    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const p = ticket.getPayload(); // { sub, email, email_verified, name, picture, ... }
    return {
      provider: "google",
      providerId: p.sub,
      email: p.email,
      emailVerified: !!p.email_verified,
      name: p.name || "Sahli User",
    };
  }

  if (provider === "facebook") {
    // TODO: verify Facebook user access token with Graph API if you enable FB later.
    // throw new Error("Facebook OAuth not configured");
    return Promise.reject(new Error("Facebook OAuth not configured"));
  }

  if (provider === "apple") {
    // TODO: verify Apple identity token (JWT) with Apple public keys or private key if using services ID.
    return Promise.reject(new Error("Apple OAuth not configured"));
  }

  throw new Error("Unsupported provider");
}
