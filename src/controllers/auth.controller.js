// src/controllers/auth.controller.js
import bcrypt from "bcrypt";
import dayjs from "dayjs";
import User from "../models/User.js";
import { ok, fail } from "../helpers/response.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../helpers/jwt.js";
import { verifyOAuth } from "../helpers/oauth.js";
import { sendCodeEmail } from "../services/emailVerification.js";
import PendingSignup from "../models/PendingSignup.js";
import { generate6Digit } from "../helpers/code.js";
import { sendCodeWhatsApp } from "../services/phoneVerification.js";

const CODE_TTL_MS = 60 * 1000; // 1 minute for the code
const PENDING_TTL_MS = 48 * 60 * 60 * 1000; // 48h cleanup TTL

export const register = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    // Extra safety: require at least email or phone
    const fieldErrors = [];
    if (!email && !phone) {
      fieldErrors.push({
        field: "email",
        message: "Email or phone is required",
      });
      fieldErrors.push({
        field: "phone",
        message: "Email or phone is required",
      });
    }

    if (fieldErrors.length) {
      // same shape as MyShop/MyProduct: message + data[]
      return fail(res, "Please fix the highlighted fields", 400, fieldErrors);
    }

    // User already exists
    const taken =
      (email && (await User.findOne({ email }))) ||
      (phone && (await User.findOne({ phone })));

    if (taken) {
      const data = [];
      if (email) {
        data.push({
          field: "email",
          message: "This email is already in use",
        });
      }
      if (phone) {
        data.push({
          field: "phone",
          message: "This phone number is already in use",
        });
      }

      return fail(res, "User already exists", 409, data);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const code = generate6Digit();
    const now = Date.now();
    const codeExpiresAt = new Date(now + CODE_TTL_MS);
    const cleanupAt = new Date(now + PENDING_TTL_MS);

    const or = [];
    if (email) or.push({ email });
    if (phone) or.push({ phone });
    let pending = or.length ? await PendingSignup.findOne({ $or: or }) : null;

    if (pending) {
      pending.name = name;
      pending.passwordHash = passwordHash;
      pending.code = String(code);
      pending.codeExpiresAt = codeExpiresAt;
      pending.cleanupAt = cleanupAt;
      await pending.save();
    } else {
      pending = await PendingSignup.create({
        name,
        email: email || undefined,
        phone: phone || undefined,
        passwordHash,
        code: String(code),
        codeExpiresAt,
        cleanupAt,
      });
    }

    // Send through the right channel
    if (email) {
      sendCodeEmail({ to: email, name, code }).catch((err) =>
        console.error("Failed to send email code:", err?.message)
      );
    } else if (phone) {
      sendCodeWhatsApp({ to: phone, name, code }).catch((err) =>
        console.error("Failed to send WhatsApp code:", err?.message)
      );
    }

    return ok(
      res,
      { pending: true, pendingId: pending._id.toString() },
      "Verification code sent",
      202
    );
  } catch (e) {
    next(e);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, phone, password } = req.body;
    const user = await User.findOne(email ? { email } : { phone }).select(
      "+password"
    );

    if (!user || !user.isActive) {
      const data = [];

      if (email) {
        data.push({
          field: "email",
          message: "Invalid email or password",
        });
      } else if (phone) {
        data.push({
          field: "phone",
          message: "Invalid phone or password",
        });
      }

      data.push({
        field: "password",
        message: "Invalid credentials",
      });

      return fail(res, "Invalid credentials", 401, data);
    }

    const okPass = await bcrypt.compare(password, user.password || "");
    if (!okPass) {
      const data = [
        {
          field: email ? "email" : "phone",
          message: "Invalid email/phone or password",
        },
        {
          field: "password",
          message: "Invalid credentials",
        },
      ];
      return fail(res, "Invalid credentials", 401, data);
    }

    user.lastLoginAt = dayjs().toDate();
    await user.save();

    const access = signAccessToken({
      sub: user._id.toString(),
      roles: user.roles,
      email: user.email,
    });
    const refresh = signRefreshToken({ sub: user._id.toString() });

    return ok(
      res,
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          roles: user.roles,
        },
        access,
        refresh,
      },
      "Logged in"
    );
  } catch (e) {
    next(e);
  }
};

export const oauthLogin = async (req, res, next) => {
  try {
    const { provider, token } = req.body;
    // 1) Verify token and normalize profile
    const profile = await verifyOAuth({ provider, token });
    // { provider, providerId, email, emailVerified, name }

    // 2) Find existing user by provider mapping OR by email
    let user = await User.findOne({
      "providers.provider": provider,
      "providers.providerId": profile.providerId,
    });

    if (!user && profile.email) {
      user = await User.findOne({ email: profile.email });
    }

    // 3) Create or update user
    if (!user) {
      user = await User.create({
        name: profile.name,
        email: profile.email || undefined,
        emailVerified: !!profile.emailVerified,
        roles: ["customer"],
        providers: [
          {
            provider: profile.provider,
            providerId: profile.providerId,
            emailVerified: !!profile.emailVerified,
          },
        ],
      });
    } else {
      const hasProvider = user.providers.some(
        (p) =>
          p.provider === profile.provider && p.providerId === profile.providerId
      );
      if (!hasProvider) {
        user.providers.push({
          provider: profile.provider,
          providerId: profile.providerId,
          emailVerified: !!profile.emailVerified,
        });
      }
      if (profile.emailVerified && !user.emailVerified)
        user.emailVerified = true;
      if (!user.name && profile.name) user.name = profile.name;
      await user.save();
    }

    if (!user.isActive) return fail(res, "Account disabled", 403);

    user.lastLoginAt = dayjs().toDate();
    await user.save();

    const access = signAccessToken({
      sub: user._id.toString(),
      roles: user.roles,
    });
    const refresh = signRefreshToken({ sub: user._id.toString() });

    return ok(
      res,
      {
        user: { id: user._id, name: user.name, roles: user.roles },
        access,
        refresh,
      },
      `Logged in with ${provider}`
    );
  } catch (e) {
    next(e);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return fail(res, "Not found", 404);

    return ok(res, {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      roles: user.roles,
    });
  } catch (e) {
    next(e);
  }
};

export const verifyCode = async (req, res, next) => {
  try {
    console.log("hahahahaahh");
    const { pendingId, code } = req.body;
    if (!pendingId || !code) return fail(res, "Missing parameters", 400);
    const pending = await PendingSignup.findById(pendingId);
    if (!pending) return fail(res, "Verification expired or not found", 400);

    if (pending.codeExpiresAt < new Date()) {
      // Don't delete — allow resend
      return fail(res, "Code expired", 400);
    }

    const submitted = String(code).trim().replace(/\D/g, "");
    const saved = String(pending.code).trim().replace(/\D/g, "");
    if (submitted.length !== 6 || submitted !== saved) {
      return fail(res, "Invalid code", 400);
    }

    // final conflict
    const conflictOr = [];
    if (pending.email) conflictOr.push({ email: pending.email });
    if (pending.phone) conflictOr.push({ phone: pending.phone });
    const conflict = conflictOr.length
      ? await User.findOne({ $or: conflictOr })
      : null;
    if (conflict) {
      await PendingSignup.deleteOne({ _id: pending._id });
      return fail(res, "Email/phone already in use", 409);
    }

    // create user
    const user = await User.create({
      name: pending.name,
      email: pending.email,
      phone: pending.phone,
      password: pending.passwordHash,
      roles: pending.roles,
      emailVerified: !!pending.email,
      lastLoginAt: new Date(),
    });

    // remove pending
    await PendingSignup.deleteOne({ _id: pending._id });

    // tokens
    const access = signAccessToken({
      sub: user._id.toString(),
      roles: user.roles,
    });
    const refresh = signRefreshToken({ sub: user._id.toString() });

    return ok(
      res,
      {
        user: {
          id: user._id,
          name: user.name,
          roles: user.roles,
          email: user.email,
          phone: user.phone,
          emailVerified: user.emailVerified,
        },
        access,
        refresh,
      },
      "Verified and account created"
    );
  } catch (e) {
    console.error("verifyCode error:", e);
    next(e);
  }
};

export const resendCode = async (req, res, next) => {
  try {
    const { pendingId, email, phone } = req.body;

    let pending = null;
    if (pendingId) pending = await PendingSignup.findById(pendingId);
    if (!pending && email)
      pending = await PendingSignup.findOne({ email }).sort({ createdAt: -1 });
    if (!pending && phone)
      pending = await PendingSignup.findOne({ phone }).sort({ createdAt: -1 });
    if (!pending) return fail(res, "Pending signup not found", 404);

    const code = generate6Digit();
    pending.code = String(code);
    pending.codeExpiresAt = new Date(Date.now() + CODE_TTL_MS);
    await pending.save();

    if (pending.email) {
      await sendCodeEmail({ to: pending.email, name: pending.name, code });
    } else if (pending.phone) {
      await sendCodeWhatsApp({ to: pending.phone, name: pending.name, code });
    }

    return ok(
      res,
      { resent: true, pendingId: pending._id.toString(), expiresIn: 60 },
      "Code resent"
    );
  } catch (e) {
    next(e);
  }
};

export const refreshTokens = async (req, res, next) => {
  try {
    const { refresh } = req.body;

    if (!refresh) {
      return fail(res, "Missing refresh token", 401);
    }

    let payload;
    try {
      payload = verifyRefreshToken(refresh);
      // payload.sub = userId
    } catch (err) {
      console.error("refreshTokens verify error:", err?.message);
      return fail(res, "Invalid or expired refresh token", 401);
    }

    const userId = payload.sub;
    if (!userId) {
      return fail(res, "Invalid token payload", 401);
    }

    const user = await User.findById(userId);
    if (!user || !user.isActive) {
      return fail(res, "User not found or inactive", 401);
    }

    const access = signAccessToken({
      sub: user._id.toString(),
      roles: user.roles,
      email: user.email,
    });

    const newRefresh = signRefreshToken({
      sub: user._id.toString(),
    });

    return ok(
      res,
      {
        access,
        refresh: newRefresh,
      },
      "Tokens refreshed"
    );
  } catch (e) {
    console.error("refreshTokens error:", e);
    next(e);
  }
};
