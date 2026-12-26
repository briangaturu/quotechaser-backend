import { boolean, index, integer, numeric, pgEnum, pgTable, timestamp, uuid, varchar, text } from "drizzle-orm/pg-core";
export const quotationStatusEnum = pgEnum("quotation_status", [
    "DRAFT", "SENT", "VIEWED", "APPROVED", "REJECTED", "EXPIRED"
]);
export const followUpStatusEnum = pgEnum("follow_up_status", [
    "SCHEDULED", "DUE", "SENDING", "COMPLETED", "FAILED", "CANCELLED", "PAUSED"
]);
export const timestampColumns = {
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
};
export const businesses = pgTable("businesses", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 254 }),
    phone: varchar("phone", { length: 40 }),
    address: text("address"),
    defaultCurrency: varchar("default_currency", { length: 3 }).notNull().default("USD"),
    emailSignature: text("email_signature"),
    notificationPreferences: text("notification_preferences").notNull().default("{}"),
    ...timestampColumns
});
export const users = pgTable("users", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    email: varchar("email", { length: 254 }).notNull().unique(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    ...timestampColumns
}, (table) => [
    index("users_business_id_idx").on(table.businessId)
]);
export const customers = pgTable("customers", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    address: text("address"),
    notes: text("notes"),
    ...timestampColumns
}, (table) => [
    index("customers_business_id_idx").on(table.businessId),
    index("customers_business_name_idx").on(table.businessId, table.name)
]);
export const quotations = pgTable("quotations", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id").notNull().references(() => customers.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("USD"),
    issueDate: timestamp("issue_date", { withTimezone: true }).notNull(),
    expiryDate: timestamp("expiry_date", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    status: quotationStatusEnum("status").notNull().default("DRAFT"),
    internalNotes: text("internal_notes"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    ...timestampColumns
}, (table) => [
    index("quotations_business_id_idx").on(table.businessId),
    index("quotations_customer_id_idx").on(table.customerId),
    index("quotations_status_idx").on(table.businessId, table.status)
]);
export const followUpSchedules = pgTable("follow_up_schedules", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    intervalDays: integer("interval_days").notNull(),
    sequenceOrder: integer("sequence_order").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    status: followUpStatusEnum("status").notNull().default("SCHEDULED"),
    paused: boolean("paused").notNull().default(false),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    ...timestampColumns
}, (table) => [
    index("follow_up_schedules_due_idx").on(table.status, table.scheduledAt),
    index("follow_up_schedules_business_idx").on(table.businessId),
    index("follow_up_schedules_quotation_idx").on(table.quotationId)
]);
export const followUpLogs = pgTable("follow_up_logs", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    quotationId: uuid("quotation_id").notNull().references(() => quotations.id, { onDelete: "cascade" }),
    scheduleId: uuid("schedule_id").references(() => followUpSchedules.id, { onDelete: "set null" }),
    action: varchar("action", { length: 80 }).notNull(),
    status: varchar("status", { length: 40 }).notNull(),
    providerMessageId: varchar("provider_message_id", { length: 255 }),
    errorMessage: text("error_message"),
    ...timestampColumns
}, (table) => [
    index("follow_up_logs_business_idx").on(table.businessId),
    index("follow_up_logs_schedule_idx").on(table.scheduleId)
]);
export const emailTemplates = pgTable("email_templates", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().references(() => businesses.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    subject: varchar("subject", { length: 255 }).notNull(),
    body: text("body").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    ...timestampColumns
}, (table) => [
    index("email_templates_business_idx").on(table.businessId)
]);
export const businessSettings = pgTable("business_settings", {
    id: uuid("id").primaryKey().defaultRandom(),
    businessId: uuid("business_id").notNull().unique().references(() => businesses.id, { onDelete: "cascade" }),
    followUpIntervals: text("follow_up_intervals").notNull().default("[2,5,10]"),
    ...timestampColumns
});
