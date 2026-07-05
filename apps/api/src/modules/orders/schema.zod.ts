import { z } from "zod";

export const createOrderSchema = z.object({
  body: z.object({
    tableId: z.string().uuid(),
    items: z
      .array(
        z.object({
          menuItemId: z.string().uuid(),
          quantity: z.number().int().positive(),
          notes: z.string().max(200).optional(),
        }),
      )
      .min(1),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    status: z.enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"]),
  }),
});

export const addItemsToOrderSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    items: z
      .array(
        z.object({
          menuItemId: z.string().uuid(),
          quantity: z.number().int().positive(),
          notes: z.string().max(200).optional(),
        }),
      )
      .min(1),
  }),
});

export const orderParamsSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>["body"];
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>["body"];
export type AddItemsInput = z.infer<typeof addItemsToOrderSchema>["body"];
