// zod schemas for input validation.

import { z } from "zod";

export const branchCreate = z.object({
  name: z.string().min(1).max(60),
  address: z.string().max(200).optional().nullable(),
});
export const branchUpdate = branchCreate.partial();

export const userCreate = z.object({
  employeeId: z.string().regex(/^\d{4,12}$/, "工号必须为 4–12 位数字"),
  name: z.string().min(1).max(40),
  password: z.string().min(8).max(72),
  role: z.enum(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]),
  branchId: z.string().min(1).nullable(),
});
export const userUpdate = z
  .object({
    employeeId: z.string().regex(/^\d{4,12}$/).optional(),
    name: z.string().min(1).max(40).optional(),
    password: z.string().min(8).max(72).optional(),
    role: z.enum(["ADMIN", "COUNTER", "ACCOUNT_MANAGER"]).optional(),
    branchId: z.string().min(1).nullable().optional(),
  })
  .strict();

export const blockedDateCreate = z.object({
  branchId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式 YYYY-MM-DD"),
  reason: z.string().min(1).max(200),
});

export const appointmentCreate = z.object({
  branchId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(["AM", "PM"]),
  businessType: z.string().min(1).max(40),
  companyName: z.string().min(1).max(80),
});
export const appointmentUpdate = appointmentCreate.partial();
