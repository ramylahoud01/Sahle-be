// controllers/productController.js
import Product from "../models/Product.js";
import { ok, fail } from "../helpers/response.js";
import Category from "../models/Category.js";
import mongoose from "mongoose";

const normalizeAttributes = (rawAttrs) => {
  if (!rawAttrs || typeof rawAttrs !== "object") return {};
  return rawAttrs;
};

export const createProduct = async (req, res, next) => {
  try {
    const {
      shop,
      category,
      subcategoryId,
      title,
      price,
      description = "",
      images = [],
      stock = 0,
    } = req.body || {};

    const sub = req._subcategory; // from validator
    const normalizedAttrs = req._normalizedAttrs || req.body.attributes || {};

    const productPayload = {
      shop,
      category,
      subcategoryId,
      subcategoryName: sub?.name || "",
      title: String(title).trim(),
      price: Number(price),
      description: typeof description === "string" ? description.trim() : "",
      images,
      stock: Number(stock) || 0,
      attributes: normalizedAttrs,
    };

    const product = await Product.create(productPayload);
    return ok(res, product, "Created", 201);
  } catch (e) {
    next(e);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const prod = await Product.findById(req.params.id);
    if (!prod) return fail(res, "Not found", 404);

    const nextCategoryId = req.body.category ?? prod.category;
    const nextSubcategoryId = req.body.subcategoryId ?? prod.subcategoryId;

    if (!nextSubcategoryId) return fail(res, "subcategoryId is required", 422);
    if (!mongoose.isValidObjectId(nextCategoryId))
      return fail(res, "invalid category id", 422);
    if (!mongoose.isValidObjectId(nextSubcategoryId))
      return fail(res, "invalid subcategory id", 422);

    const cat = await Category.findById(nextCategoryId).lean();
    if (!cat) return fail(res, "category not found", 404);

    const sub = (
      Array.isArray(cat.subcategories) ? cat.subcategories : []
    ).find(
      (s) =>
        s &&
        String(s._id) === String(nextSubcategoryId) &&
        (s.isActive === undefined || s.isActive)
    );
    if (!sub) return fail(res, "invalid subcategory for this category", 422);

    if (req.body.category !== undefined) prod.category = nextCategoryId;
    if (req.body.subcategoryId !== undefined)
      prod.subcategoryId = nextSubcategoryId;
    // keep name in sync
    prod.subcategoryName = sub.name;

    if (req.body.title !== undefined) prod.title = req.body.title;
    if (req.body.price !== undefined) prod.price = req.body.price;
    if (req.body.description !== undefined)
      prod.description = req.body.description;
    if (req.body.images !== undefined)
      prod.images = Array.isArray(req.body.images) ? req.body.images : [];
    if (req.body.stock !== undefined) prod.stock = req.body.stock;
    if (req.body.isActive !== undefined) prod.isActive = !!req.body.isActive;

    await prod.save();
    return ok(res, prod, "Updated");
  } catch (e) {
    next(e);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const prod = await Product.findByIdAndDelete(req.params.id);
    if (!prod) return fail(res, "Not found", 404);
    return ok(res, null, "Deleted");
  } catch (e) {
    next(e);
  }
};

export const getProduct = async (req, res, next) => {
  try {
    const prod = await Product.findById(req.params.id)
      .populate("shop category subcategoryId")
      .lean();

    if (!prod) return fail(res, "Not found", 404);
    // ensure subcategoryName present (backward-compat if older records lacked it)
    if (!prod.subcategoryName && prod.category?._id) {
      const cat = await Category.findById(prod.category._id).lean();
      const sub = cat?.subcategories?.find(
        (s) => String(s._id) === String(prod.subcategoryId)
      );
      prod.subcategoryName = sub?.name || "";
    }

    return ok(res, prod);
  } catch (e) {
    next(e);
  }
};

// controllers/productController.js

export const listProducts = async (req, res, next) => {
  try {
    const { q, category, subcategoryId, priceFrom, priceTo } = req.query;

    // pagination params
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 5, 1);
    const skip = (page - 1) * limit;

    // base filter
    const filter = { isActive: true };

    // category filters
    if (category) filter.category = category;
    if (subcategoryId) filter.subcategoryId = subcategoryId;

    // price range filter
    if (priceFrom || priceTo) {
      filter.price = {};
      if (priceFrom) filter.price.$gte = parseFloat(priceFrom);
      if (priceTo) filter.price.$lte = parseFloat(priceTo);
    }

    // text search
    const trimmedQ = (q || "").trim();
    const useTextSearch = Boolean(trimmedQ);

    if (useTextSearch) {
      // using Mongo text index on title/description
      filter.$text = { $search: trimmedQ };
    }

    // total count before pagination
    const total = await Product.countDocuments(filter);

    // base query
    let query = Product.find(filter)
      .populate("shop", "name image address")
      .populate("category", "name")
      .skip(skip)
      .limit(limit);

    // if text search: sort by text score
    if (useTextSearch) {
      query = query.sort({ score: { $meta: "textScore" } });
      // optional: expose score in select
      // query = query.select({ score: { $meta: "textScore" }, title: 1, price: 1 });
    } else {
      // default sort: newest first
      query = query.sort({ createdAt: -1 });
    }

    const items = await query;

    const pageSize = items.length;
    const hasMore = skip + pageSize < total;

    return ok(res, {
      items,
      total,
      page,
      pageSize,
      hasMore,
    });
  } catch (e) {
    next(e);
  }
};

export const listProductsByShopId = async (req, res, next) => {
  try {
    const { shopId } = req.params;
    const {
      category,
      subcategoryId,
      min,
      max,
      search,
      page = 1,
      limit = 20,
    } = req.query;
    if (!mongoose.isValidObjectId(shopId))
      return fail(res, "invalid shop id", 422);

    const filter = { shop: shopId };

    // Category filters
    if (category) filter.category = category;
    if (subcategoryId) filter.subcategoryId = subcategoryId;

    // Price range filter
    if (min || max) {
      filter.price = {};
      if (min) filter.price.$gte = Number(min);
      if (max) filter.price.$lte = Number(max);
    }

    // Search filter - search in title and description
    if (search && search.trim()) {
      filter.$or = [
        { title: { $regex: search.trim(), $options: "i" } },
        { description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate("shop", "name image address")
        .populate("category", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Product.countDocuments(filter),
    ]);

    return ok(res, { items, page: Number(page), limit: Number(limit), total });
  } catch (e) {
    next(e);
  }
};
