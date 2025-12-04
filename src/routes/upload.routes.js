// src/routes/upload.routes.js
import { Router } from "express";
import multer from "multer";
import { auth /*, rbac*/ } from "../Middleware/auth.js";
import { uploadFile } from "../controllers/upload.controller.js";

const router = Router();

// We keep the file only in memory, then send buffer to Cloudinary
const storage = multer.memoryStorage();
const upload = multer({ storage });

router.post(
  "/",
  auth,
  // rbac("seller", "admin"),
  upload.single("file"),
  uploadFile
);

export default router;
