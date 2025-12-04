import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import { ok, fail } from "../helpers/response.js";

export const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id }).populate("items.product", "title price images");
    return ok(res, cart || { user: req.user.id, items: [] });
  } catch (e) { next(e); }
};

export const addCartItem = async (req, res, next) => {
  try {
    const { product: productId, qty } = req.body;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) return fail(res, "Product not found", 404);
    if (product.stock < qty) return fail(res, "Insufficient stock", 400);

    const cart = await Cart.findOneAndUpdate(
      { user: req.user.id, "items.product": { $ne: productId } },
      { $push: { items: { product: productId, qty, priceSnapshot: product.price } } },
      { new: true }
    );

    if (cart) return ok(res, cart, "Added");

    // If already exists, increment qty
    const cart2 = await Cart.findOneAndUpdate(
      { user: req.user.id, "items.product": productId },
      { $inc: { "items.$.qty": qty } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ) || await Cart.create({ user: req.user.id, items: [{ product: productId, qty, priceSnapshot: product.price }] });

    return ok(res, cart2, "Added");
  } catch (e) { next(e); }
};

export const patchCartItem = async (req, res, next) => {
  try {
    const { id } = req.params; // cart item _id
    const { qty } = req.body;
    const cart = await Cart.findOne({ user: req.user.id, "items._id": id });
    if (!cart) return fail(res, "Item not found", 404);

    const item = cart.items.id(id);
    if (qty <= 0) {
      item.deleteOne();
    } else {
      // Check stock
      const prod = await Product.findById(item.product);
      if (!prod || prod.stock < qty) return fail(res, "Insufficient stock", 400);
      item.qty = qty;
      item.priceSnapshot = prod.price;
    }
    await cart.save();
    return ok(res, cart, "Updated");
  } catch (e) { next(e); }
};

export const deleteCartItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cart = await Cart.findOne({ user: req.user.id, "items._id": id });
    if (!cart) return fail(res, "Item not found", 404);
    cart.items.id(id).deleteOne();
    await cart.save();
    return ok(res, cart, "Deleted");
  } catch (e) { next(e); }
};
