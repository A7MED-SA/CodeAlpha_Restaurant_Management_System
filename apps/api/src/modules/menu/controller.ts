import { Request, Response, NextFunction } from "express";
import * as menuService from "./service";

export async function listMenu(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await menuService.listMenu(req.branchId!);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function getPublicMenu(req: Request, res: Response, next: NextFunction) {
  try {
    const items = await menuService.getPublicMenu(req.params.qrToken!);
    res.json({ success: true, data: items });
  } catch (err) {
    next(err);
  }
}

export async function createItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await menuService.createItem(req.body, req.branchId!);
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await menuService.updateItem(req.params.id!, req.body, req.branchId!);
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function deleteItem(req: Request, res: Response, next: NextFunction) {
  try {
    await menuService.deleteItem(req.params.id!, req.branchId!);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}
