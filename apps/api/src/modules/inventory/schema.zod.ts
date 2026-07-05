import { z } from "zod";

export const createInventoryItemSchema = z.object({
  body: z.object({
    itemName: z.string().min(2),
    unit: z.string().min(1),
    quantityInStock: z.number().nonnegative(),
    reorderThreshold: z.number().nonnegative(),
    supplier: z.string().optional(),
  }),
});

export const updateInventorySchema = z.object({
  body: z.object({
    itemName: z.string().min(2).optional(),
    unit: z.string().min(1).optional(),
    quantityInStock: z.number().nonnegative().optional(),
    reorderThreshold: z.number().nonnegative().optional(),
    supplier: z.string().optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateInventoryInput = z.infer<typeof createInventoryItemSchema>["body"];
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>["body"];
