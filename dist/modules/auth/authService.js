import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { businesses, businessSettings, users } from "../../db/schema.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";
export async function register(input) {
    const existing = await db.query.users.findFirst({
        where: eq(users.email, input.email)
    });
    if (existing) {
        throw new AppError(409, "An account with this email already exists", "EMAIL_IN_USE");
    }
    const passwordHash = await bcrypt.hash(input.password, 12);
    const result = await db.transaction(async (tx) => {
        const [business] = await tx.insert(businesses).values({
            name: input.businessName,
            email: input.email
        }).returning();
        const [user] = await tx.insert(users).values({
            businessId: business.id,
            email: input.email,
            passwordHash,
            name: input.name
        }).returning({
            id: users.id,
            businessId: users.businessId,
            email: users.email,
            name: users.name
        });
        await tx.insert(businessSettings).values({ businessId: business.id });
        return { business, user };
    });
    return {
        token: createToken(result.user.id, result.user.businessId),
        user: result.user,
        business: result.business
    };
}
export async function login(input) {
    const user = await db.query.users.findFirst({
        where: eq(users.email, input.email)
    });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
        throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
    }
    const business = await db.query.businesses.findFirst({
        where: eq(businesses.id, user.businessId)
    });
    return {
        token: createToken(user.id, user.businessId),
        user: {
            id: user.id,
            businessId: user.businessId,
            email: user.email,
            name: user.name
        },
        business
    };
}
export async function getCurrentUser(userId) {
    const user = await db.query.users.findFirst({
        where: eq(users.id, userId)
    });
    if (!user) {
        throw new AppError(401, "User not found", "UNAUTHENTICATED");
    }
    const business = await db.query.businesses.findFirst({
        where: eq(businesses.id, user.businessId)
    });
    return {
        user: {
            id: user.id,
            businessId: user.businessId,
            email: user.email,
            name: user.name
        },
        business
    };
}
function createToken(userId, businessId) {
    return jwt.sign({ userId, businessId }, env.JWT_SECRET, {
        expiresIn: env.JWT_EXPIRES_IN
    });
}
