// models/Category.js
import mongoose from "mongoose";

const { Schema } = mongoose;

// Dynamic field definition per SUBCATEGORY
const FieldSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },    // e.g. "brand"
    label: { type: String, required: true, trim: true },  // e.g. "Brand"
    inputType: {
      type: String,
      enum: ["text", "number", "select", "multi-select", "boolean"],
      required: true,
    },
    required: { type: Boolean, default: false },
    options: {
      type: [String], // for select / multi-select
      default: [],
    },
    placeholder: { type: String, default: "" },
  },
  { _id: false }
);

const SubcategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },

    // dynamic fields specific to this subcategory
    fields: { type: [FieldSchema], default: [] },
  },
  {
    _id: true,   
  }
);

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    description: { type: String, default: "" },
    isActive: { type: Boolean, default: true },

    // MaterialCommunityIcons name (string)
    icon: { type: String, default: "" },

    subcategories: {
      type: [SubcategorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export default mongoose.model("Category", CategorySchema);
