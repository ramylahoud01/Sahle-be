import { Router } from "express";
import { auth, rbac } from "../Middleware/auth.js";
import { listUsers, updateUser } from "../controllers/user.controller.js";

const router = Router();

router.get("/", auth, rbac("admin"), listUsers);
router.patch("/:id", auth, rbac("admin"), updateUser);

export default router;
