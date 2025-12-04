import { Router } from "express";
import { auth } from "../Middleware/auth.js";
import validateRequest from "../Middleware/validateRequest.js";
import { body, param } from "express-validator";
import { getCart, addCartItem, patchCartItem, deleteCartItem } from "../controllers/cart.controller.js";

const router = Router();

router.get("/", auth, getCart);

router.post(
  "/items",
  auth,
  [body("product").isMongoId(), body("qty").isInt({ min: 1 })],
  validateRequest,
  addCartItem
);

router.patch(
  "/items/:id",
  auth,
  [param("id").isMongoId(), body("qty").isInt({ min: 0 })],
  validateRequest,
  patchCartItem
);

router.delete(
  "/items/:id",
  auth,
  [param("id").isMongoId()],
  validateRequest,
  deleteCartItem
);

export default router;
