import { z } from "zod";

export const createInventoryItemSchema = z.object({
  itemName: z.string().min(2, "Name must be at least 2 characters"),
  unit: z.string().min(1, "Unit is required"),
  quantityInStock: z.number().min(0, "Quantity cannot be negative"),
  reorderThreshold: z.number().min(0, "Threshold cannot be negative"),
  supplier: z.string().optional(),
});

export const updateInventoryItemSchema = z.object({
  itemName: z.string().min(2).optional(),
  unit: z.string().min(1).optional(),
  quantityInStock: z.number().min(0).optional(),
  reorderThreshold: z.number().min(0).optional(),
  supplier: z.string().optional(),
});

export const restockInventorySchema = z.object({
  quantity: z.number().positive("Quantity must be positive"),
});

export const inventoryFormSchema = z.object({
  itemName: z.string().min(2, "Name must be at least 2 characters"),
  unit: z.string().min(1, "Unit is required"),
  quantityInStock: z.number().min(0, "Quantity cannot be negative"),
  reorderThreshold: z.number().min(0, "Threshold cannot be negative"),
  supplier: z.string().optional(),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;
export type RestockInventoryInput = z.infer<typeof restockInventorySchema>;
export type InventoryFormInput = z.infer<typeof inventoryFormSchema>;
