// src/Middleware/auth.js
import { verifyAccessToken } from "../helpers/jwt.js";
import { fail } from "../helpers/response.js";

export const auth = (req, res, next) => {
  const hdr = req.headers.authorization || "";
  const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
  if (!token) return fail(res, "Unauthorized", 401);
  try {
    const payload = verifyAccessToken(token); // { sub, roles, iat, exp }
    req.user = {
      id: payload.sub,
      roles: payload.roles || [],
      email: payload.email,
    };
    next();
  } catch {
    return fail(res, "Unauthorized", 401);
  }
};

export const rbac =
  (...allowed) =>
  (req, res, next) => {
    const roles = req.user?.roles || [];
    if (!roles.some((r) => allowed.includes(r)))
      return fail(res, "Forbidden", 403);
    next();
  };
