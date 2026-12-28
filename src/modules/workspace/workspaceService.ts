import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  businessSettings, businesses, customers, emailTemplates,
  followUpSchedules, quotations
} from "../../db/schema.js";
import { AppError } from "../../utils/errors.js";

type CustomerInput = Omit<typeof customers.$inferInsert, "businessId" | "id" | "createdAt" | "updatedAt">;
type QuotationInput = Omit<typeof quotations.$inferInsert, "businessId" | "id" | "createdAt" | "updatedAt" | "sentAt" | "approvedAt" | "rejectedAt">;
type FollowUpInput = Omit<typeof followUpSchedules.$inferInsert, "businessId" | "id" | "createdAt" | "updatedAt" | "sentAt" | "cancelledAt">;
type TemplateInput = Omit<typeof emailTemplates.$inferInsert, "businessId" | "id" | "createdAt" | "updatedAt">;

async function ensureOwned<T>(query: Promise<T | undefined>, message: string): Promise<T> {
  const row = await query;
  if (!row) throw new AppError(404, message, "NOT_FOUND");
  return row;
}

export function listCustomers(businessId: string) {
  return db.select().from(customers).where(eq(customers.businessId, businessId)).orderBy(desc(customers.createdAt));
}
export async function createCustomer(businessId: string, input: CustomerInput) {
  const [row] = await db.insert(customers).values({ ...input, businessId }).returning();
  return row;
}
export async function updateCustomer(businessId: string, id: string, input: CustomerInput) {
  await ensureOwned(db.select({ id: customers.id }).from(customers).where(and(eq(customers.id, id), eq(customers.businessId, businessId))).then((rows) => rows[0]), "Customer not found");
  const [row] = await db.update(customers).set({ ...input, updatedAt: new Date() }).where(and(eq(customers.id, id), eq(customers.businessId, businessId))).returning();
  return row;
}
export async function deleteCustomer(businessId: string, id: string) {
  await ensureOwned(db.select({ id: customers.id }).from(customers).where(and(eq(customers.id, id), eq(customers.businessId, businessId))).then((rows) => rows[0]), "Customer not found");
  await db.delete(customers).where(and(eq(customers.id, id), eq(customers.businessId, businessId)));
  return { deleted: true };
}

export function listQuotations(businessId: string) {
  return db.select({
    id: quotations.id, businessId: quotations.businessId, customerId: quotations.customerId,
    title: quotations.title, description: quotations.description, amount: quotations.amount,
    currency: quotations.currency, issueDate: quotations.issueDate, expiryDate: quotations.expiryDate,
    sentAt: quotations.sentAt, status: quotations.status, internalNotes: quotations.internalNotes,
    approvedAt: quotations.approvedAt, rejectedAt: quotations.rejectedAt, createdAt: quotations.createdAt,
    updatedAt: quotations.updatedAt, customerName: customers.name, customerEmail: customers.email
  }).from(quotations).leftJoin(customers, eq(quotations.customerId, customers.id))
    .where(eq(quotations.businessId, businessId)).orderBy(desc(quotations.createdAt));
}
export async function createQuotation(businessId: string, input: QuotationInput) {
  await ensureOwned(db.select({ id: customers.id }).from(customers).where(and(eq(customers.id, input.customerId), eq(customers.businessId, businessId))).then((rows) => rows[0]), "Customer not found");
  const [row] = await db.insert(quotations).values({ ...input, businessId }).returning();
  return row;
}
export async function updateQuotation(businessId: string, id: string, input: QuotationInput) {
  await ensureOwned(db.select({ id: quotations.id }).from(quotations).where(and(eq(quotations.id, id), eq(quotations.businessId, businessId))).then((rows) => rows[0]), "Quotation not found");
  await ensureOwned(db.select({ id: customers.id }).from(customers).where(and(eq(customers.id, input.customerId), eq(customers.businessId, businessId))).then((rows) => rows[0]), "Customer not found");
  const [row] = await db.update(quotations).set({ ...input, updatedAt: new Date() }).where(and(eq(quotations.id, id), eq(quotations.businessId, businessId))).returning();
  return row;
}
export async function deleteQuotation(businessId: string, id: string) {
  await ensureOwned(db.select({ id: quotations.id }).from(quotations).where(and(eq(quotations.id, id), eq(quotations.businessId, businessId))).then((rows) => rows[0]), "Quotation not found");
  await db.delete(quotations).where(and(eq(quotations.id, id), eq(quotations.businessId, businessId)));
  return { deleted: true };
}

export function listFollowUps(businessId: string) {
  return db.select({
    id: followUpSchedules.id, name: followUpSchedules.name, intervalDays: followUpSchedules.intervalDays,
    sequenceOrder: followUpSchedules.sequenceOrder, scheduledAt: followUpSchedules.scheduledAt,
    sentAt: followUpSchedules.sentAt, status: followUpSchedules.status, paused: followUpSchedules.paused,
    quotationId: followUpSchedules.quotationId, quotationTitle: quotations.title, customerName: customers.name,
    createdAt: followUpSchedules.createdAt
  }).from(followUpSchedules).leftJoin(quotations, eq(followUpSchedules.quotationId, quotations.id))
    .leftJoin(customers, eq(quotations.customerId, customers.id))
    .where(eq(followUpSchedules.businessId, businessId)).orderBy(desc(followUpSchedules.scheduledAt));
}
export async function createFollowUp(businessId: string, input: FollowUpInput) {
  await ensureOwned(db.select({ id: quotations.id }).from(quotations).where(and(eq(quotations.id, input.quotationId), eq(quotations.businessId, businessId))).then((rows) => rows[0]), "Quotation not found");
  const [row] = await db.insert(followUpSchedules).values({ ...input, businessId }).returning();
  return row;
}
export async function updateFollowUp(businessId: string, id: string, input: FollowUpInput) {
  await ensureOwned(db.select({ id: followUpSchedules.id }).from(followUpSchedules).where(and(eq(followUpSchedules.id, id), eq(followUpSchedules.businessId, businessId))).then((rows) => rows[0]), "Follow-up not found");
  const [row] = await db.update(followUpSchedules).set({ ...input, updatedAt: new Date() }).where(and(eq(followUpSchedules.id, id), eq(followUpSchedules.businessId, businessId))).returning();
  return row;
}
export async function deleteFollowUp(businessId: string, id: string) {
  await ensureOwned(db.select({ id: followUpSchedules.id }).from(followUpSchedules).where(and(eq(followUpSchedules.id, id), eq(followUpSchedules.businessId, businessId))).then((rows) => rows[0]), "Follow-up not found");
  await db.delete(followUpSchedules).where(and(eq(followUpSchedules.id, id), eq(followUpSchedules.businessId, businessId)));
  return { deleted: true };
}

export function listTemplates(businessId: string) {
  return db.select().from(emailTemplates).where(eq(emailTemplates.businessId, businessId)).orderBy(desc(emailTemplates.createdAt));
}
export async function createTemplate(businessId: string, input: TemplateInput) {
  if (input.isDefault) await db.update(emailTemplates).set({ isDefault: false }).where(eq(emailTemplates.businessId, businessId));
  const [row] = await db.insert(emailTemplates).values({ ...input, businessId }).returning();
  return row;
}
export async function updateTemplate(businessId: string, id: string, input: TemplateInput) {
  await ensureOwned(db.select({ id: emailTemplates.id }).from(emailTemplates).where(and(eq(emailTemplates.id, id), eq(emailTemplates.businessId, businessId))).then((rows) => rows[0]), "Template not found");
  if (input.isDefault) await db.update(emailTemplates).set({ isDefault: false }).where(eq(emailTemplates.businessId, businessId));
  const [row] = await db.update(emailTemplates).set({ ...input, updatedAt: new Date() }).where(and(eq(emailTemplates.id, id), eq(emailTemplates.businessId, businessId))).returning();
  return row;
}
export async function deleteTemplate(businessId: string, id: string) {
  await ensureOwned(db.select({ id: emailTemplates.id }).from(emailTemplates).where(and(eq(emailTemplates.id, id), eq(emailTemplates.businessId, businessId))).then((rows) => rows[0]), "Template not found");
  await db.delete(emailTemplates).where(and(eq(emailTemplates.id, id), eq(emailTemplates.businessId, businessId)));
  return { deleted: true };
}

export async function getSettings(businessId: string) {
  const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId));
  const [settings] = await db.select().from(businessSettings).where(eq(businessSettings.businessId, businessId));
  return { business, settings };
}
export async function updateSettings(
  businessId: string,
  input: {
    businessName?: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    defaultCurrency?: string;
    emailSignature?: string | null;
    notificationPreferences?: Record<string, boolean>;
    followUpIntervals: number[];
  }
) {
  const { businessName, email, phone, address, defaultCurrency, emailSignature, notificationPreferences, followUpIntervals } = input;
  const [business] = await db.update(businesses).set({
    ...(businessName ? { name: businessName } : {}),
    ...(email !== undefined ? { email } : {}),
    ...(phone !== undefined ? { phone } : {}),
    ...(address !== undefined ? { address } : {}),
    ...(defaultCurrency ? { defaultCurrency } : {}),
    ...(emailSignature !== undefined ? { emailSignature } : {}),
    ...(notificationPreferences ? { notificationPreferences: JSON.stringify(notificationPreferences) } : {}),
    updatedAt: new Date()
  }).where(eq(businesses.id, businessId)).returning();
  await db.insert(businessSettings).values({ businessId, followUpIntervals: JSON.stringify(followUpIntervals) })
    .onConflictDoUpdate({ target: businessSettings.businessId, set: { followUpIntervals: JSON.stringify(followUpIntervals), updatedAt: new Date() } });
  return { business, settings: { businessId, followUpIntervals } };
}

export async function getDashboard(businessId: string) {
  const [counts] = await db.select({
    total: sql<number>`count(*)::int`,
    pending: sql<number>`count(*) filter (where ${quotations.status} not in ('APPROVED','REJECTED','EXPIRED'))::int`,
    potentialRevenue: sql<string>`coalesce(sum(case when ${quotations.status} not in ('APPROVED','REJECTED','EXPIRED') then ${quotations.amount} else 0 end),0)::text`
  }).from(quotations).where(eq(quotations.businessId, businessId));
  const [overdue] = await db.select({ count: sql<number>`count(*)::int` }).from(followUpSchedules)
    .where(and(eq(followUpSchedules.businessId, businessId), eq(followUpSchedules.status, "SCHEDULED"), sql`${followUpSchedules.scheduledAt} < now()`));
  return { totalQuotations: counts?.total ?? 0, pendingQuotations: counts?.pending ?? 0, overdueFollowUps: overdue?.count ?? 0, potentialRevenue: counts?.potentialRevenue ?? "0" };
}
