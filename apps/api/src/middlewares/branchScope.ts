import { Request, Response, NextFunction } from "express";

export function branchScope(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  if (req.user.role === "SUPER_ADMIN") {
    const branchId = req.query.branchId as string | undefined;
    if (branchId) {
      req.branchId = branchId;
    }
  } else {
    if (!req.user.branchId) {
      return res.status(400).json({ success: false, message: "User has no branch assigned" });
    }
    req.branchId = req.user.branchId;
  }

  next();
}
