import { loginSchema, registerSchema } from "../../validators/authValidators.js";
import * as authService from "./authService.js";
export async function register(req, res, next) {
    try {
        const input = registerSchema.parse(req.body);
        res.status(201).json(await authService.register(input));
    }
    catch (error) {
        next(error);
    }
}
export async function login(req, res, next) {
    try {
        const input = loginSchema.parse(req.body);
        res.json(await authService.login(input));
    }
    catch (error) {
        next(error);
    }
}
export async function me(req, res, next) {
    try {
        res.json(await authService.getCurrentUser(req.auth.userId));
    }
    catch (error) {
        next(error);
    }
}
export function logout(_req, res) {
    res.json({ message: "Logged out" });
}
