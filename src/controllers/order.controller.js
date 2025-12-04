import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { ok, fail } from "../helpers/response.js";

export const createOrder = async (req, res, next) => {
  try {
    const { items, deliveryFee = 0 } = req.body;

    // Validate items, rebuild with current price snapshot and title
    const hydrated = [];
    for (const it of items) {
      const prod = await Product.findById(it.product);
      if (!prod || !prod.isActive) return fail(res, "Product not available", 400);
      if (prod.stock < it.qty) return fail(res, `Insufficient stock for ${prod.title}`, 400);
      hydrated.push({ product: prod._id, title: prod.title, price: prod.price, qty: it.qty });
    }
    const subtotal = hydrated.reduce((s, it) => s + it.price * it.qty, 0);
    const total = subtotal + Number(deliveryFee);

    // Decrease stock (basic, race conditions omitted for brevity)
    for (const it of hydrated) {
      await Product.updateOne({ _id: it.product, stock: { $gte: it.qty } }, { $inc: { stock: -it.qty } });
    }

    const order = await Order.create({
      user: req.user.id,
      items: hydrated,
      subtotal,
      deliveryFee: Number(deliveryFee),
      total
    });

    return ok(res, order, "Order created", 201);
  } catch (e) { next(e); }
};

export const myOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
    return ok(res, orders);
  } catch (e) { next(e); }
};

// Seller/Admin status updates
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const patch = {};
    if (req.body.paymentStatus) patch.paymentStatus = req.body.paymentStatus;
    if (req.body.fulfillmentStatus) patch.fulfillmentStatus = req.body.fulfillmentStatus;
    if (req.body.assignedDriver) patch.assignedDriver = req.body.assignedDriver;
    const order = await Order.findByIdAndUpdate(id, patch, { new: true });
    if (!order) return fail(res, "Not found", 404);
    return ok(res, order, "Updated");
  } catch (e) { next(e); }
};
