import { z } from "zod";

const ingredientSchema = z.object({
  inventoryItemId: z.string().uuid(),
  quantityUsed: z.number().positive(),
});

export const createMenuItemSchema = z.object({
  name: z.string().min(2),
  description: z.string().max(500).optional(),
  price: z.number().positive(),
  category: z.string().min(2),
  imageUrl: z.string().url().optional(),
  ingredients: z.array(ingredientSchema).min(1, "At least one ingredient is required"),
});

export const updateMenuItemSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().max(500).optional(),
  price: z.number().positive().optional(),
  category: z.string().min(2).optional(),
  isAvailable: z.boolean().optional(),
  imageUrl: z.string().url().optional(),
  ingredients: z.array(ingredientSchema).optional(),
});

export const menuItemFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().max(500).optional(),
  price: z.number().positive("Price must be positive"),
  category: z.string().min(2, "Category is required"),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  ingredients: z
    .array(ingredientSchema)
    .min(1, "At least one ingredient is required"),
});

export type IngredientInput = z.infer<typeof ingredientSchema>;
export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type MenuItemFormInput = z.infer<typeof menuItemFormSchema>;
