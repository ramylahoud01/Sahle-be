import { body, param } from "express-validator";

export const createOrderValidator = [
  body("items").isArray({ min: 1 }),
  body("items.*.product").isMongoId(),
  body("items.*.qty").isInt({ min: 1 }),
  body("deliveryFee").optional().isFloat({ min: 0 })
];

export const updateOrderStatusValidator = [
  param("id").isMongoId(),
  body("paymentStatus").optional().isIn(["pending", "paid", "failed", "refunded"]),
  body("fulfillmentStatus").optional().isIn(["pending", "processing", "shipped", "delivered", "cancelled"]),
  body("assignedDriver").optional().isMongoId()
];
