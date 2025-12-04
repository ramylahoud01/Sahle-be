// routes/category.routes.js
import { Router } from "express";
import { auth, rbac } from "../Middleware/auth.js";
import {
  createCategory, listCategories, getCategory,
  updateCategory, deleteCategory
} from "../controllers/category.controller.js";

const router = Router();

// reads
router.get("/", listCategories);
router.get("/:id", getCategory);
router.post("/", /*auth, rbac("admin"),*/ createCategory);
router.patch("/:id", auth, rbac("admin"), updateCategory);
router.delete("/:id", auth, rbac("admin"), deleteCategory);

export default router;
