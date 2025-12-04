import path from "path";
import Shop from "../models/Shop.js";
import { ok, fail } from "../helpers/response.js";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { sendShopCreatedEmail } from "../services/emailVerification.js";

// Normalize image from body
function normalizeImageFromBody(body) {
  const raw = body?.image || body?.imageUrl;
  if (!raw) return undefined;

  if (typeof raw === "string") {
    const url = raw;
    const filename = path.basename(url);
    return { url, filename };
  }

  if (typeof raw === "object" && raw.url) {
    const url = raw.url;
    const filename = raw.filename || path.basename(url);
    return { url, filename };
  }

  return undefined;
}

export const createShop = async (req, res, next) => {
  try {
    const { name, address, description, location, themeColor } = req.body;

    // image comes from body (already normalized from upload path / object)
    const image = normalizeImageFromBody(req.body);

    const payload = {
      owner: req.user.id,
      name: String(name).trim(),
      address: String(address).trim(), // required now
      ...(description ? { description: String(description).trim() } : {}),
      ...(image ? { image } : {}), // schema requires it, validator should enforce
      ...(location && typeof location === "object"
        ? {
            location: {
              lat: Number(location.lat),
              lng: Number(location.lng),
            },
          }
        : {}),
      ...(themeColor ? { themeColor: String(themeColor).trim() } : {}),
    };

    const shop = await Shop.create(payload);
    console.log("req", req.user);
    // fire-and-forget email, do not block the response on failure
    if (req.user && req.user.email) {
      sendShopCreatedEmail({
        to: req.user.email,
        name: req.user.name || req.user.fullName || "",
        shopName: shop.name,
        shopId: shop._id.toString(),
      }).catch((err) => {
        console.error("Failed to send shop created email:", err);
      });
    }

    return res.status(201).json({
      data: shop,
      message: "Created",
      shopUrl: `${process.env.FRONTEND_URL}/shop/${shop._id}`,
    });
  } catch (e) {
    next(e);
  }
};

export const myShops = async (req, res, next) => {
  try {
    const ownerId = req.user.id;
    const { search, page = 1, limit = 20 } = req.query;
    // Build match query
    const matchQuery = {
      owner: new mongoose.Types.ObjectId(ownerId),
    };

    // Add search filter if exists
    if (search && search.trim()) {
      matchQuery.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { address: { $regex: search.trim(), $options: "i" } },
        { city: { $regex: search.trim(), $options: "i" } },
      ];
    }

    const skipCount = (page - 1) * limit;
    // Get items with pagination
    const items = await Shop.aggregate([
      {
        $match: matchQuery,
      },
      { $sort: { createdAt: -1 } },
      { $skip: skipCount },
      { $limit: Number(limit) },
      {
        $lookup: {
          from: "products",
          let: { shopId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$shop", "$$shopId"] },
              },
            },
            { $count: "count" },
          ],
          as: "productStats",
        },
      },
      {
        $addFields: {
          productCount: {
            $ifNull: [{ $arrayElemAt: ["$productStats.count", 0] }, 0],
          },
        },
      },
      {
        $project: {
          productStats: 0,
        },
      },
    ]);

    // Get total count for pagination
    const totalResult = await Shop.aggregate([
      {
        $match: matchQuery,
      },
      { $count: "total" },
    ]);

    const total = totalResult.length > 0 ? totalResult[0].total : 0;
    return ok(
      res,
      { items, page: Number(page), limit: Number(limit), total },
      "My shops"
    );
  } catch (e) {
    next(e);
  }
};

export const listShops = async (req, res, next) => {
  try {
    const shops = await Shop.find({})
      .populate("owner", "name")
      .sort({ createdAt: -1 });
    return ok(res, shops);
  } catch (e) {
    next(e);
  }
};

export const updateShop = async (req, res, next) => {
  try {
    const image = normalizeImageFromBody(req.body);
    const update = { ...req.body, ...(image ? { image } : {}) };

    const shop = await Shop.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      update,
      { new: true }
    );
    if (!shop) return fail(res, "Not found or forbidden", 404);
    return ok(res, shop, "Updated");
  } catch (e) {
    next(e);
  }
};

export const deleteShop = async (req, res, next) => {
  try {
    const shop = await Shop.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!shop) return fail(res, "Not found or forbidden", 404);
    return ok(res, null, "Deleted");
  } catch (e) {
    next(e);
  }
};

export const getShopById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) return fail(res, "Invalid id", 400);

    const shop = await Shop.findById(id);

    if (!shop) return fail(res, "Not found", 404);
    return ok(res, shop);
  } catch (e) {
    next(e);
  }
};

export const getShopProducts = async (req, res, next) => {
  try {
    const { id: shopId } = req.params;
    const { q, priceFrom, priceTo, categoryId, subcategoryId } = req.query;

    // pagination params
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
    const skip = (page - 1) * limit;

    // base filter: products from this shop only
    const filter = {
      shop: shopId,
      isActive: true,
    };

    // category filter (by id)
    if (categoryId) {
      filter.category = categoryId;
    }

    // subcategory filter (by id)
    if (subcategoryId) {
      filter.subcategoryId = subcategoryId;
    }

    // price range filter
    if (priceFrom || priceTo) {
      filter.price = {};
      if (priceFrom) filter.price.$gte = parseFloat(priceFrom);
      if (priceTo) filter.price.$lte = parseFloat(priceTo);
    }

    // text search on product title/description
    const trimmedQ = (q || "").trim();
    const useTextSearch = Boolean(trimmedQ);

    if (useTextSearch) {
      // Option 1: If you have text index on Product
      // filter.$text = { $search: trimmedQ };

      // Option 2: Regex search (no index needed)
      filter.$or = [
        { title: { $regex: trimmedQ, $options: "i" } },
        { description: { $regex: trimmedQ, $options: "i" } },
      ];
    }

    // total count before pagination
    const total = await Product.countDocuments(filter);

    // base query
    let query = Product.find(filter)
      .populate("shop", "name image address")
      .populate("category", "name")
      .skip(skip)
      .limit(limit);

    // sorting
    if (useTextSearch) {
      // if using text index:
      // query = query.sort({ score: { $meta: "textScore" } });
      query = query.sort({ title: 1 });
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

export const getShopSubcategories = async (req, res, next) => {
  try {
    const { id: shopId } = req.params;

    // Find all products for this shop, but only fetch the subcategory fields
    const products = await Product.find(
      { shop: shopId, isActive: true },
      { subcategoryId: 1, subcategoryName: 1 }
    );

    // Build unique subcategories
    const map = new Map();

    products.forEach((p) => {
      if (p.subcategoryId && p.subcategoryName) {
        map.set(p.subcategoryId.toString(), p.subcategoryName);
      }
    });

    const subcategories = Array.from(map.entries()).map(([id, name]) => ({
      id,
      name,
    }));

    return ok(res, { subcategories });
  } catch (e) {
    next(e);
  }
};
