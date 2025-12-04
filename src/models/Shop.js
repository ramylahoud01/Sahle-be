import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, trim: true, required: true },
    filename: { type: String, trim: true, required: true },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    lat: { type: Number },
    lng: { type: Number },
  },
  { _id: false }
);

const shopSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // REQUIRED
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },

    // OPTIONAL
    description: { type: String, trim: true },
    isVerified: { type: Boolean, default: false },

    // REQUIRED (logo)
    image: {
      type: imageSchema,
      required: true,
    },

    // OPTIONAL
    location: locationSchema,
    themeColor: { type: String, trim: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

export default mongoose.model("Shop", shopSchema);
