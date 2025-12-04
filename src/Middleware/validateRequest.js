// Middleware/validateRequest.js
import { validationResult } from "express-validator";
import { fail } from "../helpers/response.js";

export default function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const raw = result.array();
  const finalErrors = [];

  for (const err of raw) {
    const msg = err.msg;

    if (typeof msg === "string") {
      try {
        const parsed = JSON.parse(msg);
        if (
          parsed &&
          parsed.code === "DYNAMIC_ATTRS" &&
          Array.isArray(parsed.errors)
        ) {
          // spread dynamic attribute errors
          finalErrors.push(...parsed.errors);
          continue;
        }
      } catch {
        // not JSON → ignore
      }
    }

    // normal express-validator error
    finalErrors.push({
      path: err.path || err.param,
      msg: typeof msg === "string" ? msg : "Invalid value",
      location: err.location,
      value: err.value,
    });
  }
  return fail(res, "Validation failed", 422, finalErrors);
}
