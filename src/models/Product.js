// models/Product.js
import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    shop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },

    subcategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    subcategoryName: { type: String, required: true, trim: true },

    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: "" },
    images: [{ type: String, required: true }],
    stock: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },

    attributes: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/* ⭐ best-way search index */
productSchema.index({
  title: "text",
  description: "text",
  subcategoryName: "text",
});

export default mongoose.model("Product", productSchema);
