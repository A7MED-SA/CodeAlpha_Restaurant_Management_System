import { z } from "zod";

export const createUserFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["BRANCH_MANAGER", "WAITER", "KITCHEN"]),
  branchId: z.string().uuid("Invalid branch ID"),
});

export const updateUserFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").optional(),
  email: z.string().email("Invalid email address").optional(),
  password: z.string().min(8, "Password must be at least 8 characters").optional(),
  role: z.enum(["BRANCH_MANAGER", "WAITER", "KITCHEN"]).optional(),
});

export type CreateUserFormInput = z.infer<typeof createUserFormSchema>;
export type UpdateUserFormInput = z.infer<typeof updateUserFormSchema>;
