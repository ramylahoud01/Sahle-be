// src/models/User.js
import mongoose from "mongoose";

const ProviderSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ["google", "facebook", "apple"], required: true },
    providerId: { type: String, required: true },
    emailVerified: { type: Boolean, default: false },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, index: true, sparse: true, lowercase: true, trim: true },
    phone: { type: String, index: true, sparse: true, trim: true },
    password: { type: String, select: false },
    roles: {
      type: [String],
      enum: ["customer", "seller", "admin", "driver"],
      default: ["customer"],
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    emailVerified: { type: Boolean, default: false },

    // social accounts linked to this user
    providers: { type: [ProviderSchema], default: [] },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

export default mongoose.model("User", UserSchema);
