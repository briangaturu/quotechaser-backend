import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import * as controller from "./authController.js";

export const authRouter = Router();

authRouter.post("/register", controller.register);
authRouter.post("/login", controller.login);
authRouter.post("/logout", requireAuth, controller.logout);
authRouter.get("/me", requireAuth, controller.me);
