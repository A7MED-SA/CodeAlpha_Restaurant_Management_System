import { z } from "zod";

export const createBranchSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    address: z.string().min(5),
    phone: z.string().min(7),
  }),
});

export const updateBranchSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    address: z.string().min(5).optional(),
    phone: z.string().min(7).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const toggleBranchSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const branchSummarySchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const updateUserSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    password: z.string().min(8).optional(),
    role: z.enum(["BRANCH_MANAGER", "WAITER", "KITCHEN"]).optional(),
  }),
  params: z.object({
    id: z.string().uuid(),
  }),
});

export const createUserSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(["BRANCH_MANAGER", "WAITER", "KITCHEN"]),
    branchId: z.string().uuid(),
  }),
});

export const userParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid(),
  }),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>["body"];
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>["body"];
