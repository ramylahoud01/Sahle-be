// src/routes/auth.routes.js
import { Router } from "express";
import rateLimit from "express-rate-limit";
import validateRequest from "../Middleware/validateRequest.js";
import {
  registerValidator,
  loginValidator,
  oauthLoginValidator,
} from "../validations/auth.js";
import {
  register,
  login,
  me,
  oauthLogin,
  resendCode,
  verifyCode,
  refreshTokens,
} from "../controllers/auth.controller.js";
import { auth } from "../Middleware/auth.js";

const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});

router.post("/login", limiter, loginValidator, validateRequest, login);
router.post("/register", limiter, registerValidator, validateRequest, register);

router.post(
  "/oauth",
  limiter,
  oauthLoginValidator,
  validateRequest,
  oauthLogin
);
router.get("/me", auth, me);
router.post("/verify-code", verifyCode);
router.post("/resend-code", resendCode);
router.post("/refresh", refreshTokens);

export default router;
