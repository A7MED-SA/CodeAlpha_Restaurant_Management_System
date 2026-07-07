import { Request, Response, NextFunction } from "express";
import * as reportsService from "./service";

export async function dailySales(req: Request, res: Response, next: NextFunction) {
  try {
    const date = req.query.date as string | undefined;
    const result = await reportsService.getDailySales(req.branchId!, date);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function topItems(req: Request, res: Response, next: NextFunction) {
  try {
    const range = (req.query.range as string) || "7d";
    const result = await reportsService.getTopItems(req.branchId!, range);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function stockAlerts(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await reportsService.getStockAlerts(req.branchId!);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function financialSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const result = await reportsService.getFinancialSummary(req.branchId!, startDate, endDate);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function branchesComparison(req: Request, res: Response, next: NextFunction) {
  try {
    const { startDate, endDate } = req.query as { startDate: string; endDate: string };
    const result = await reportsService.getBranchesComparison(startDate, endDate);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
