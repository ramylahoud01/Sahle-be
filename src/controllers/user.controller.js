import User from "../models/User.js";
import { ok } from "../helpers/response.js";

export const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return ok(res, users);
  } catch (e) { next(e); }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const allowed = ["name", "phone", "email", "roles", "isActive"];
    const patch = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => allowed.includes(k))
    );
    const user = await User.findByIdAndUpdate(id, patch, { new: true }).select("-password");
    return ok(res, user, "Updated");
  } catch (e) { next(e); }
};
