import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/prisma.client";
import { AppError } from "../../utils/AppError";
import { env } from "../../config/env";
import { RegisterInput, LoginInput } from "./schema.zod";

interface TokenPayload {
  id: string;
  role: string;
  branchId: string | null;
}

interface AuthResult {
  user: { id: string; name: string; email: string; role: string; branchId: string | null };
  accessToken: string;
  refreshToken: string;
}

function generateTokens(user: { id: string; role: string; branchId: string | null }): {
  accessToken: string;
  refreshToken: string;
} {
  const payload: TokenPayload = { id: user.id, role: user.role, branchId: user.branchId };

  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: "15m" });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

  return { accessToken, refreshToken };
}

export async function register(data: RegisterInput, requesterRole?: string): Promise<AuthResult> {
  if (requesterRole === "BRANCH_MANAGER" && (data.role === "SUPER_ADMIN" || data.role === "BRANCH_MANAGER")) {
    throw new AppError(403, "Cannot assign a role higher than your own");
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError(409, "Email already registered");
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
      role: data.role as "SUPER_ADMIN" | "BRANCH_MANAGER" | "WAITER" | "KITCHEN",
      branchId: data.branchId ?? null,
    },
    select: { id: true, name: true, email: true, role: true, branchId: true },
  });

  const tokens = generateTokens(user);

  return { user, ...tokens };
}

export async function login(data: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) {
    throw new AppError(401, "Invalid email or password");
  }

  const tokens = generateTokens({
    id: user.id,
    role: user.role,
    branchId: user.branchId,
  });

  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role, branchId: user.branchId },
    ...tokens,
  };
}

export async function refreshToken(token: string): Promise<AuthResult> {
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as TokenPayload;
  } catch {
    throw new AppError(401, "Invalid refresh token");
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, name: true, email: true, role: true, branchId: true },
  });

  if (!user) {
    throw new AppError(401, "Invalid refresh token");
  }

  const tokens = generateTokens(user);

  return { user, ...tokens };
}
