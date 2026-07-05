import { z } from "zod";

export const createMenuItemSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    description: z.string().max(500).optional(),
    price: z.number().positive(),
    category: z.string().min(2),
    imageUrl: z.string().url().optional(),
    ingredients: z
      .array(
        z.object({
          inventoryItemId: z.string().uuid(),
          quantityUsed: z.number().positive(),
        }),
      )
      .min(1),
  }),
});

export const updateMenuItemSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    description: z.string().max(500).optional(),
    price: z.number().positive().optional(),
    category: z.string().min(2).optional(),
    isAvailable: z.boolean().optional(),
    imageUrl: z.string().url().optional(),
    ingredients: z
      .array(
        z.object({
          inventoryItemId: z.string().uuid(),
          quantityUsed: z.number().positive(),
        }),
      )
      .optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const deleteMenuItemSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const publicMenuSchema = z.object({
  params: z.object({
    qrToken: z.string().uuid(),
  }),
});

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>["body"];
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>["body"];
