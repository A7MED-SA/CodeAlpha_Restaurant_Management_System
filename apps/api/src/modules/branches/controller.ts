import { Request, Response, NextFunction } from "express";
import * as branchService from "./service";

export async function createBranch(req: Request, res: Response, next: NextFunction) {
  try {
    const branch = await branchService.createBranch(req.body);
    res.status(201).json({ success: true, data: branch });
  } catch (err) {
    next(err);
  }
}

export async function listBranches(req: Request, res: Response, next: NextFunction) {
  try {
    const branches = await branchService.listBranches();
    res.json({ success: true, data: branches });
  } catch (err) {
    next(err);
  }
}

export async function getBranchSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const summary = await branchService.getBranchSummary(
      req.params.id!,
      req.user?.role,
      req.user?.branchId,
    );
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
}

export async function updateBranch(req: Request, res: Response, next: NextFunction) {
  try {
    const branch = await branchService.updateBranch(req.params.id!, req.body);
    res.json({ success: true, data: branch });
  } catch (err) {
    next(err);
  }
}

export async function toggleBranchActive(req: Request, res: Response, next: NextFunction) {
  try {
    const force = req.body.force === true;
    const result = await branchService.toggleBranchActive(req.params.id!, force);

    if ("requiresConfirmation" in result) {
      res.status(409).json({
        success: false,
        message: "Branch has active orders. Confirm to proceed.",
        data: { requiresConfirmation: true, activeOrders: result.activeOrders },
      });
      return;
    }

    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await branchService.createUser(req.body, req.user!.role);
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const users = await branchService.listUsers(req.branchId!);
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function getUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await branchService.getUser(req.params.id!, req.branchId!);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await branchService.updateUser(
      req.params.id!,
      req.body,
      req.branchId!,
      req.user!.role,
    );
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function deactivateUser(req: Request, res: Response, next: NextFunction) {
  try {
    await branchService.deactivateUser(req.params.id!, req.user!.id, req.branchId!);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
