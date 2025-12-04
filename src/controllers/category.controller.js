// controllers/category.controller.js
import Category from "../models/Category.js";
import { ok, fail } from "../helpers/response.js";

const ALLOWED_INPUT_TYPES = ["text", "number", "select", "multi-select", "boolean"];

const normalizeFields = (fields) => {
  if (!Array.isArray(fields)) return [];

  return fields
    .filter(
      (f) =>
        f &&
        typeof f.key === "string" &&
        f.key.trim() &&
        typeof f.inputType === "string"
    )
    .map((f) => {
      const key = f.key.trim();
      const label =
        typeof f.label === "string" && f.label.trim()
          ? f.label.trim()
          : key.charAt(0).toUpperCase() + key.slice(1);

      const inputType = ALLOWED_INPUT_TYPES.includes(f.inputType)
        ? f.inputType
        : "text";

      return {
        key,
        label,
        inputType,
        required: !!f.required,
        options: Array.isArray(f.options)
          ? f.options.map((o) => String(o))
          : [],
        placeholder:
          typeof f.placeholder === "string" ? f.placeholder : "",
      };
    });
};

/** Create */
export const createCategory = async (req, res, next) => {
  try {
    const {
      name,
      description = "",
      isActive = true,
      icon = "",
      subcategories = [],
    } = req.body || {};

    if (!name || typeof name !== "string" || !name.trim()) {
      return fail(res, "name is required", 422);
    }

    // unique name (schema unique handles it, but give friendly error)
    const exists = await Category.findOne({ name: name.trim() }).lean();
    if (exists) return fail(res, "Category exists", 409);

    // sanitize subcategories + their fields
    const safeSubs = Array.isArray(subcategories)
      ? subcategories
          .filter((s) => s && typeof s.name === "string" && s.name.trim())
          .map((s) => ({
            name: s.name.trim(),
            description:
              typeof s.description === "string" ? s.description : "",
            isActive:
              s.isActive !== undefined ? !!s.isActive : true,
            fields: normalizeFields(s.fields),
          }))
      : [];

    const cat = await Category.create({
      name: name.trim(),
      description,
      isActive: !!isActive,
      icon,
      subcategories: safeSubs,
    });

    return ok(res, cat, "Created", 201);
  } catch (e) {
    if (e?.code === 11000) return fail(res, "Category exists", 409);
    next(e);
  }
};

/** Update */
export const updateCategory = async (req, res, next) => {
  try {
    const cat = await Category.findById(req.params.id);
    if (!cat) return fail(res, "Not found", 404);

    const { name, description, isActive, icon, subcategories } = req.body || {};

    if (name !== undefined) cat.name = String(name).trim();
    if (description !== undefined) cat.description = String(description);
    if (isActive !== undefined) cat.isActive = !!isActive;
    if (icon !== undefined) cat.icon = String(icon);

    if (subcategories !== undefined) {
      const safeSubs = Array.isArray(subcategories)
        ? subcategories
            .filter((s) => s && typeof s.name === "string" && s.name.trim())
            .map((s) => ({
              name: s.name.trim(),
              description: typeof s.description === "string" ? s.description : "",
              isActive: s.isActive !== undefined ? !!s.isActive : true,
            }))
        : [];
      cat.subcategories = safeSubs;
    }

    await cat.save();
    return ok(res, cat, "Updated");
  } catch (e) {
    if (e?.code === 11000) return fail(res, "Category name already in use", 409);
    next(e);
  }
};

/** List
 *  Query:
 *   - includeInactive=1 → include inactive categories & subcategories
 */
export const listCategories = async (req, res, next) => {
  try {
    const includeInactive = String(req.query.includeInactive || "").toLowerCase() === "1";
    // base filter: only active unless overridden
    const filter = includeInactive ? {} : { isActive: true };

    // fetch all, then filter subcategories (active only by default)
    const items = await Category.find(filter).sort({ name: 1 }).lean();

    const mapped = items.map((c) => ({
      _id: c._id,
      name: c.name,
      description: c.description,
      icon: c.icon,
      isActive: c.isActive,
      subcategories: (Array.isArray(c.subcategories) ? c.subcategories : []).filter(
        (s) => includeInactive || s.isActive === true
      ),
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    }));
    return ok(res, mapped);
  } catch (e) {
    next(e);
  }
};

/** Get by ID */
export const getCategory = async (req, res, next) => {
  try {
    const includeInactive = String(req.query.includeInactive || "").toLowerCase() === "1";
    const cat = await Category.findById(req.params.id).lean();
    if (!cat) return fail(res, "Not found", 404);

    const data = {
      _id: cat._id,
      name: cat.name,
      description: cat.description,
      icon: cat.icon,
      isActive: cat.isActive,
      subcategories: (Array.isArray(cat.subcategories) ? cat.subcategories : []).filter(
        (s) => includeInactive || s.isActive === true
      ),
      createdAt: cat.createdAt,
      updatedAt: cat.updatedAt,
    };

    return ok(res, data);
  } catch (e) {
    next(e);
  }
};

/** Delete */
export const deleteCategory = async (req, res, next) => {
  try {
    const cat = await Category.findByIdAndDelete(req.params.id);
    if (!cat) return fail(res, "Not found", 404);
    return ok(res, null, "Deleted");
  } catch (e) {
    next(e);
  }
};
