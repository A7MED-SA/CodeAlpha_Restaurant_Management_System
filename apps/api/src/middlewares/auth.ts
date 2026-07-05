import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { UserRole } from "@prisma/client";

interface JwtPayload {
  id: string;
  role: UserRole;
  branchId: string | null;
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    req.user = { id: payload.id, email: "", role: payload.role, branchId: payload.branchId };
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
}
