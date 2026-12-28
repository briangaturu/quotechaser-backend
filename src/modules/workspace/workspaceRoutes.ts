import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { requireAuth } from "../../middleware/auth.js";
import * as service from "./workspaceService.js";

export const workspaceRouter = Router();
workspaceRouter.use(requireAuth);

const idParams = z.object({ id: z.string().uuid() });

const customerSchema = z.object({
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(""),
  address: z.string().trim().max(1000).optional().default(""),
  notes: z.string().trim().max(5000).optional().default("")
});

const quotationSchema = z.object({
  customerId: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional().default(""),
  amount: z.coerce.number().positive().transform((value) => value.toFixed(2)),
  currency: z.string().trim().length(3).default("USD").transform((value) => value.toUpperCase()),
  issueDate: z.coerce.date(),
  expiryDate: z.coerce.date().optional().nullable(),
  status: z.enum(["DRAFT", "SENT", "VIEWED", "APPROVED", "REJECTED", "EXPIRED"]).optional(),
  internalNotes: z.string().trim().max(5000).optional().default("")
});

const followUpSchema = z.object({
  quotationId: z.string().uuid(),
  name: z.string().trim().min(1).max(160),
  intervalDays: z.coerce.number().int().min(1),
  sequenceOrder: z.coerce.number().int().min(1),
  scheduledAt: z.coerce.date(),
  status: z.enum(["SCHEDULED", "DUE", "SENDING", "COMPLETED", "FAILED", "CANCELLED", "PAUSED"]).optional(),
  paused: z.boolean().optional()
});

const templateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  subject: z.string().trim().min(1).max(255),
  body: z.string().trim().min(1),
  isDefault: z.boolean().optional()
});

const settingsSchema = z.object({
  followUpIntervals: z.array(z.number().int().positive()).min(1).max(20),
  businessName: z.string().trim().min(1).max(160).optional(),
  email: z.string().trim().email().max(254).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(1000).optional().nullable(),
  defaultCurrency: z.string().trim().length(3).optional(),
  emailSignature: z.string().trim().max(5000).optional().nullable(),
  notificationPreferences: z.record(z.boolean()).optional()
});

function handler(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json(await fn(req));
    } catch (error) {
      next(error);
    }
  };
}

workspaceRouter.get("/customers", handler((req) => service.listCustomers(req.auth!.businessId)));
workspaceRouter.post("/customers", handler((req) => service.createCustomer(req.auth!.businessId, customerSchema.parse(req.body))));
workspaceRouter.put("/customers/:id", handler((req) => service.updateCustomer(req.auth!.businessId, idParams.parse(req.params).id, customerSchema.parse(req.body))));
workspaceRouter.delete("/customers/:id", handler((req) => service.deleteCustomer(req.auth!.businessId, idParams.parse(req.params).id)));

workspaceRouter.get("/quotations", handler((req) => service.listQuotations(req.auth!.businessId)));
workspaceRouter.post("/quotations", handler((req) => service.createQuotation(req.auth!.businessId, quotationSchema.parse(req.body))));
workspaceRouter.put("/quotations/:id", handler((req) => service.updateQuotation(req.auth!.businessId, idParams.parse(req.params).id, quotationSchema.parse(req.body))));
workspaceRouter.delete("/quotations/:id", handler((req) => service.deleteQuotation(req.auth!.businessId, idParams.parse(req.params).id)));

workspaceRouter.get("/follow-ups", handler((req) => service.listFollowUps(req.auth!.businessId)));
workspaceRouter.post("/follow-ups", handler((req) => service.createFollowUp(req.auth!.businessId, followUpSchema.parse(req.body))));
workspaceRouter.put("/follow-ups/:id", handler((req) => service.updateFollowUp(req.auth!.businessId, idParams.parse(req.params).id, followUpSchema.parse(req.body))));
workspaceRouter.delete("/follow-ups/:id", handler((req) => service.deleteFollowUp(req.auth!.businessId, idParams.parse(req.params).id)));

workspaceRouter.get("/templates", handler((req) => service.listTemplates(req.auth!.businessId)));
workspaceRouter.post("/templates", handler((req) => service.createTemplate(req.auth!.businessId, templateSchema.parse(req.body))));
workspaceRouter.put("/templates/:id", handler((req) => service.updateTemplate(req.auth!.businessId, idParams.parse(req.params).id, templateSchema.parse(req.body))));
workspaceRouter.delete("/templates/:id", handler((req) => service.deleteTemplate(req.auth!.businessId, idParams.parse(req.params).id)));

workspaceRouter.get("/settings", handler((req) => service.getSettings(req.auth!.businessId)));
workspaceRouter.put("/settings", handler((req) => service.updateSettings(req.auth!.businessId, settingsSchema.parse(req.body))));
workspaceRouter.get("/dashboard", handler((req) => service.getDashboard(req.auth!.businessId)));
