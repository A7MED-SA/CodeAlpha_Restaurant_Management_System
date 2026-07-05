import { z } from "zod";

export const createTableSchema = z.object({
  tableNumber: z.number().int().positive(),
  capacity: z.number().int().positive().max(20),
});

export const updateTableSchema = z.object({
  tableNumber: z.number().int().positive().optional(),
  capacity: z.number().int().positive().max(20).optional(),
});

export const updateTableStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "OCCUPIED", "RESERVED"]),
});

export type CreateTableInput = z.infer<typeof createTableSchema>;
export type UpdateTableInput = z.infer<typeof updateTableSchema>;
export type UpdateTableStatusInput = z.infer<typeof updateTableStatusSchema>;
export type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED";
