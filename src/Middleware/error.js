// src/Middleware/error.js
import { fail } from "../helpers/response.js";

export default function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const msg = status >= 500 ? "Internal server error" : err.message || "Error";
  // hide stack traces in production
  return fail(res, msg, status);
}
