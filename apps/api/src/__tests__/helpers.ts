import jwt from "jsonwebtoken";
import { env } from "../config/env";

interface TokenOptions {
  id?: string;
  role?: string;
  branchId?: string | null;
}

export function generateTestToken(opts: TokenOptions = {}): string {
  return jwt.sign(
    {
      id: opts.id ?? "test-user-id",
      role: opts.role ?? "SUPER_ADMIN",
      branchId: opts.branchId ?? null,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: "15m" },
  );
}
