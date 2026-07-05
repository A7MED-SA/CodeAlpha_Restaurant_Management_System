import { Request, Response, NextFunction } from "express";
import * as tableService from "./service";
import { getIO } from "../../sockets";

export async function listTables(req: Request, res: Response, next: NextFunction) {
  try {
    const tables = await tableService.listTables(req.branchId!);
    res.json({ success: true, data: tables });
  } catch (err) {
    next(err);
  }
}

export async function createTable(req: Request, res: Response, next: NextFunction) {
  try {
    const table = await tableService.createTable(req.body, req.branchId!);
    res.status(201).json({ success: true, data: table });
  } catch (err) {
    next(err);
  }
}

export async function getQRCode(req: Request, res: Response, next: NextFunction) {
  try {
    const buffer = await tableService.getQRCode(req.params.id!, req.branchId!);
    res.set("Content-Type", "image/png");
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function updateTable(req: Request, res: Response, next: NextFunction) {
  try {
    const table = await tableService.updateTable(req.params.id!, req.body, req.branchId!);
    res.json({ success: true, data: table });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const table = await tableService.updateStatus(req.params.id!, req.body.status, req.branchId!);

    getIO().to(`branch:${req.branchId!}`).emit("table:statusChanged", {
      tableId: table.id,
      status: table.status,
      tableNumber: table.tableNumber,
    });

    res.json({ success: true, data: table });
  } catch (err) {
    next(err);
  }
}
