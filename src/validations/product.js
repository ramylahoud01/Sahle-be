// validations/productValidators.js
import { body, param, query } from "express-validator";
import Category from "../models/Category.js";

export const createProductValidator = [
  body("shop").isMongoId().withMessage("shop is required"),

  body("category")
    .isMongoId()
    .withMessage("category is required")
    .bail()
    .custom(async (value, { req }) => {
      const cat = await Category.findById(value).lean();
      if (!cat) {
        throw new Error("category not found");
      }
      // keep category on req for later validators / controller
      req._category = cat;
      return true;
    }),

  body("subcategoryId")
    .isMongoId()
    .withMessage("subcategoryId is required")
    .bail()
    .custom((value, { req }) => {
      const cat = req._category;
      if (!cat) {
        // category validator already produced an error
        return true;
      }

      const sub = (
        Array.isArray(cat.subcategories) ? cat.subcategories : []
      ).find(
        (s) =>
          s &&
          String(s._id) === String(value) &&
          (s.isActive === undefined || s.isActive)
      );

      if (!sub) {
        throw new Error("invalid subcategory for this category");
      }

      // keep sub on req (has .fields for dynamic attrs)
      req._subcategory = sub;
      return true;
    }),

  body("title").trim().notEmpty().withMessage("title is required"),

  body("price").isFloat({ min: 0 }).withMessage("price must be >= 0"),

  // MATCH shop image logic:
  body("images").custom((val) => {
    if (!Array.isArray(val) || val.length === 0) {
      throw new Error("image is required");
    }
    return true;
  }),

  body("description").optional().isString(),
  body("stock").optional().isInt({ min: 0 }),

  body("attributes")
    .optional()
    .isObject()
    .withMessage("attributes must be an object")
    .bail()
    .custom((attrs, { req }) => {
      const sub = req._subcategory;
      if (!sub) {
        // if subcategory is invalid, that validator already added an error
        return true;
      }

      const dynamicFields = Array.isArray(sub.fields) ? sub.fields : [];
      const normalizedAttrs = attrs && typeof attrs === "object" ? attrs : {};

      const dynErrors = [];

      for (const field of dynamicFields) {
        if (!field || !field.key) continue;

        const key = field.key;
        const label = field.label || key;
        const val = normalizedAttrs[key];

        // required?
        if (field.required) {
          if (field.inputType === "boolean") {
            // boolean: accept true or false, but must at least be boolean
            if (val !== true && val !== false) {
              dynErrors.push({
                path: `attributes.${key}`,
                msg: `${label} is required`,
              });
            }
          } else {
            if (
              val === undefined ||
              val === null ||
              (typeof val === "string" && val.trim().length === 0)
            ) {
              dynErrors.push({
                path: `attributes.${key}`,
                msg: `${label} is required`,
              });
            }
          }
        }

        // type checks only if value is present
        if (
          val !== undefined &&
          val !== null &&
          !(typeof val === "string" && val.trim().length === 0)
        ) {
          if (field.inputType === "number") {
            const n = Number(val);
            if (Number.isNaN(n)) {
              dynErrors.push({
                path: `attributes.${key}`,
                msg: `${label} must be a valid number`,
              });
            }
          }

          if (
            (field.inputType === "select" ||
              field.inputType === "multi-select") &&
            Array.isArray(field.options) &&
            field.options.length > 0
          ) {
            if (field.inputType === "select") {
              if (!field.options.map(String).includes(String(val))) {
                dynErrors.push({
                  path: `attributes.${key}`,
                  msg: `${label} must be one of the available options`,
                });
              }
            } else if (field.inputType === "multi-select") {
              const arr = Array.isArray(val) ? val : [val];
              const invalid = arr.filter(
                (v) => !field.options.map(String).includes(String(v))
              );
              if (invalid.length > 0) {
                dynErrors.push({
                  path: `attributes.${key}`,
                  msg: `${label} contains invalid options`,
                });
              }
            }
          }
        }
      }

      // save normalized attrs for controller
      req._normalizedAttrs = normalizedAttrs;

      if (dynErrors.length > 0) {
        // pack them into one JSON error payload for validateRequest to unpack
        throw new Error(
          JSON.stringify({
            code: "DYNAMIC_ATTRS",
            errors: dynErrors,
          })
        );
      }

      return true;
    }),

  body("isActive").optional().isBoolean(),
];

export const updateProductValidator = [
  param("id").isMongoId(),
  body("category").optional().isMongoId(),
  body("title").optional().isString(),
  body("price").optional().isFloat({ min: 0 }),
  body("description").optional().isString(),
  body("images").optional().isArray(),
  body("stock").optional().isInt({ min: 0 }),
  body("isActive").optional().isBoolean(),
];

export const listProductsValidator = [
  query("q").optional().isString(),
  query("category").optional().isMongoId(),
  query("min").optional().isFloat({ min: 0 }),
  query("max").optional().isFloat({ min: 0 }),
  query("page").optional().isInt({ min: 1 }),
];
