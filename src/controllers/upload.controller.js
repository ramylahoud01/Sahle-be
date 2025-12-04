// src/controllers/upload.controller.js
import cloudinary from "../config/cloudinary.js";
import { ok } from "../helpers/response.js";

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "sahli", // change folder name if you want
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );

    stream.end(buffer);
  });

export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      const err = new Error("No file uploaded");
      err.status = 400;
      throw err;
    }

    const result = await uploadToCloudinary(req.file.buffer);

    // Keep the same field name `path` so your frontend continues to work
    return ok(
      res,
      {
        path: result.secure_url, // public HTTPS URL
        publicId: result.public_id, // useful later to delete/transform
      },
      "Uploaded",
      201
    );
  } catch (e) {
    next(e);
  }
};
