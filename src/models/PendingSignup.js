import mongoose from "mongoose";

const PendingSignupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true, index: true, sparse: true },
    phone: { type: String, trim: true, index: true, sparse: true },
    passwordHash: { type: String, required: true },

    code: { type: String, required: true },        // 6-digit
    codeExpiresAt: { type: Date, required: true }, // 60s window

    // Auto-clean abandoned signups after ~48h (or any duration you choose)
    cleanupAt: { type: Date, index: { expires: 0 } },

    roles: {
      type: [String],
      enum: ["customer", "seller", "admin", "driver"],
      default: ["customer"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("PendingSignup", PendingSignupSchema);
