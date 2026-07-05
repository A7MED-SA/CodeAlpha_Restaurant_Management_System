import { Request, Response, NextFunction } from "express";
import * as inventoryService from "./service";

export async function listInventory(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await inventoryService.listInventory(req.branchId!);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function createItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await inventoryService.createItem(req.body, req.branchId!);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await inventoryService.updateItem(req.params.id!, req.body, req.branchId!);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function getAlerts(req: Request, res: Response, next: NextFunction) {
  try {
    const alerts = await inventoryService.getLowStockAlerts(req.branchId!);
    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
}
