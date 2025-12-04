import { Router } from "express";
import { auth, rbac } from "../Middleware/auth.js";
import validateRequest from "../Middleware/validateRequest.js";
import {
  createShop,
  myShops,
  listShops,
  updateShop,
  deleteShop,
  getShopById,
  getShopProducts,
  getShopSubcategories,
} from "../controllers/shop.controller.js";

import { validateCreateShop } from "../validations/shop.js";

const router = Router();

router.get("/", listShops);
router.get("/me", auth, myShops);
router.get("/:id", getShopById);
router.get("/:id/products", getShopProducts);
router.get("/:id/subcategories", getShopSubcategories);
router.post("/", auth, validateCreateShop, validateRequest, createShop);

router.patch("/:id", auth, rbac("seller"), updateShop);
router.delete("/:id", auth, rbac("seller"), deleteShop);

export default router;
