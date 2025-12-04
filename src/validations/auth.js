import { body } from "express-validator";

/* ---------------- REGISTER VALIDATION ---------------- */
export const registerValidator = [
  // Name
  body("name").trim().notEmpty().withMessage("Name is required"),

  // Email required
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Please enter a valid email address"),

  // Password
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),

  // Phone (optional for now, keep future logic)
  body("phone").optional().isString().withMessage("Phone must be a string"),
];

/* ---------------- LOGIN VALIDATION ---------------- */
export const loginValidator = [
  // Email required (since phone login is disabled now)
  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .bail()
    .isEmail()
    .withMessage("Please enter a valid email address"),

  // Password
  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .bail()
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),

  // Phone (unused now, but kept for future)
  body("phone").optional().isString().withMessage("Phone must be a string"),
];

/* ---------------- OAUTH LOGIN ---------------- */
export const oauthLoginValidator = [
  body("provider")
    .isIn(["google", "facebook", "apple"])
    .withMessage("Invalid provider"),
  body("token").isString().notEmpty().withMessage("Token is required"),
];
