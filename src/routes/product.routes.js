// routes/product.routes.js
import { Router } from "express";
import { auth, rbac } from "../Middleware/auth.js";
import validateRequest from "../Middleware/validateRequest.js";
import {
  createProductValidator,
  updateProductValidator,
  listProductsValidator,
} from "../validations/product.js";
import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProduct,
  listProducts,
  listProductsByShopId,
} from "../controllers/product.controller.js";

const router = Router();

router.get("/", listProductsValidator, validateRequest, listProducts);
router.get("/shop/:shopId", auth, listProductsByShopId);
router.get("/:id", getProduct);

router.post("/", auth, createProductValidator, validateRequest, createProduct);
router.patch(
  "/:id",
  auth,
  rbac("seller", "admin"),
  updateProductValidator,
  validateRequest,
  updateProduct
);
router.delete("/:id", auth, rbac("seller", "admin"), deleteProduct);

export default router;
