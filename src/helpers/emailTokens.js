import jwt from "jsonwebtoken";
const { EMAIL_TOKEN_SECRET, EMAIL_TOKEN_EXPIRES = "24h" } = process.env;

export function signEmailVerifyToken(pendingId) {
  return jwt.sign({ type: "email_verify_create", pid: pendingId }, EMAIL_TOKEN_SECRET, { expiresIn: EMAIL_TOKEN_EXPIRES });
}

export function verifyEmailVerifyToken(token) {
  return jwt.verify(token, EMAIL_TOKEN_SECRET);
}