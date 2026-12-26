import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";
export function requireAuth(req, _res, next) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
        throw new AppError(401, "Authentication required", "UNAUTHENTICATED");
    }
    try {
        const payload = jwt.verify(header.slice(7), env.JWT_SECRET);
        req.auth = payload;
        next();
    }
    catch {
        throw new AppError(401, "Invalid or expired session", "UNAUTHENTICATED");
    }
}
