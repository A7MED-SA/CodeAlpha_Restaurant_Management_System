import { z } from "zod";

export const createOrderSchema = z.object({
  tableId: z.string().uuid(),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().positive(),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1, "The order must contain at least one item"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"]),
});

export const addItemsToOrderSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid(),
        quantity: z.number().int().positive(),
        notes: z.string().max(200).optional(),
      })
    )
    .min(1, "At least one item required"),
});

export const orderParamsSchema = z.object({
  id: z.string().uuid(),
});

export const orderQuerySchema = z.object({
  status: z.enum(["PENDING", "PREPARING", "READY", "SERVED", "PAID", "CANCELLED"]).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type AddItemsToOrderInput = z.infer<typeof addItemsToOrderSchema>;
export type OrderParams = z.infer<typeof orderParamsSchema>;
export type OrderQuery = z.infer<typeof orderQuerySchema>;

export type OrderStatus = "PENDING" | "PREPARING" | "READY" | "SERVED" | "PAID" | "CANCELLED";

export type OrderItem = {
  id: string;
  menuItemId: string;
  quantity: number;
  unitPrice: number;
  notes: string | null;
  menuItem: {
    id: string;
    name: string;
    price: string;
  };
};

export type Order = {
  id: string;
  branchId: string;
  tableId: string;
  waiterId: string | null;
  totalAmount: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  table: {
    tableNumber: number;
  };
};

export type OrderListItem = Omit<Order, "items"> & {
  items: Pick<OrderItem, "id" | "menuItemId" | "quantity" | "unitPrice" | "notes" | "menuItem">[];
};

export type CartItem = {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
};