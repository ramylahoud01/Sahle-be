import "dotenv/config.js";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import compression from "compression";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import connectDB from "./helpers/db.js";
import errorHandler from "./Middleware/error.js";
import apiRouter from "./routes/index.js";

import authRoutes from "./routes/auth.routes.js";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// security & basics
app.disable("x-powered-by");
app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: process.env.CORS_ORIGINS?.split(",") || "*",
    credentials: true, // allow cookies if needed later
  })
);
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// static uploads folder
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api", apiRouter);
// simple health check (optional but helps for mobile testing)
app.get("/", (req, res) => res.send("✅ API is running"));

// error handler
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
connectDB()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () =>
      console.log(`✓ Server running on http://192.168.1.3:${PORT}`)
    );
  })
  .catch((e) => {
    console.error("Failed to start server:", e);
    process.exit(1);
  });
