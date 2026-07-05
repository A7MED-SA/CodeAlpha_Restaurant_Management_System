import { z } from "zod";
import { UserRole } from "@prisma/client";

const roleValues = Object.values(UserRole) as [string, ...string[]];

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(8),
    role: z.enum(roleValues),
    branchId: z.string().uuid().optional(),
  }).refine(
    (data) => data.role === "SUPER_ADMIN" || data.branchId !== undefined,
    { message: "Branch ID is required for this role", path: ["branchId"] },
  ),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string(),
  }),
});

export const refreshSchema = z.object({
  cookies: z.object({
    refreshToken: z.string(),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
