import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./authValidators.js";
describe("authentication validators", () => {
    it("normalizes registration email and accepts valid registration", () => {
        const result = registerSchema.parse({
            name: "Jamie Smith",
            businessName: "Clear View Cleaning",
            email: " JAMIE@Example.COM ",
            password: "secure-password"
        });
        expect(result.email).toBe("jamie@example.com");
    });
    it("rejects weak registration passwords", () => {
        expect(() => registerSchema.parse({
            name: "Jamie Smith",
            businessName: "Clear View Cleaning",
            email: "jamie@example.com",
            password: "short"
        })).toThrow();
    });
    it("rejects malformed login email", () => {
        expect(() => loginSchema.parse({
            email: "not-an-email",
            password: "password"
        })).toThrow();
    });
});
