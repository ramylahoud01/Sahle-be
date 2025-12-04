import { body } from "express-validator";

export const validateCreateShop = [
  /* --- REQUIRED: name --- */
  body("name").trim().notEmpty().withMessage("Shop name is required"),

  /* --- REQUIRED: address --- */
  body("address")
    .trim()
    .notEmpty()
    .withMessage("Shop address is required")
    .isLength({ max: 200 })
    .withMessage("Address is too long"),

  /* --- REQUIRED: image (logo) --- */
  body("image").notEmpty().withMessage("Shop logo is required"),

  /* --- OPTIONAL --- */
  body("themeColor")
    .optional()
    .trim()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage("themeColor must be a valid HEX color (#RRGGBB)"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description max length is 500 characters"),

  body("location")
    .optional()
    .isObject()
    .withMessage("location must be an object with lat & lng"),

  body("location.lat")
    .optional()
    .isFloat()
    .withMessage("location.lat must be a number"),

  body("location.lng")
    .optional()
    .isFloat()
    .withMessage("location.lng must be a number"),
];
