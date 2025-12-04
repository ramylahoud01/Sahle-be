import { Router } from "express";
import { auth, rbac } from "../Middleware/auth.js";
import validateRequest from "../Middleware/validateRequest.js";
import { createOrderValidator, updateOrderStatusValidator } from "../validations/order.js";
import { createOrder, myOrders, updateOrderStatus } from "../controllers/order.controller.js";

const router = Router();

router.post("/", auth, createOrderValidator, validateRequest, createOrder);
router.get("/", auth, myOrders);
router.patch("/:id/status", auth, rbac("seller", "admin"), updateOrderStatusValidator, validateRequest, updateOrderStatus);

export default router;
