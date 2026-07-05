import { z } from "zod";
import { TableStatus } from "@prisma/client";

const statusValues = Object.values(TableStatus) as [string, ...string[]];

export const createTableSchema = z.object({
  body: z.object({
    tableNumber: z.number().int().positive(),
    capacity: z.number().int().positive().max(20),
  }),
});

export const updateTableSchema = z.object({
  body: z.object({
    tableNumber: z.number().int().positive().optional(),
    capacity: z.number().int().positive().max(20).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const updateTableStatusSchema = z.object({
  body: z.object({
    status: z.enum(statusValues as [string, ...string[]]),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const tableParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateTableInput = z.infer<typeof createTableSchema>["body"];
export type UpdateTableInput = z.infer<typeof updateTableSchema>["body"];
