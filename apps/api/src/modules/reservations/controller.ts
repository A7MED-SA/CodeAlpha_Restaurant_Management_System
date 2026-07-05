import { Request, Response, NextFunction } from "express";
import * as reservationService from "./service";

export async function createReservation(req: Request, res: Response, next: NextFunction) {
  try {
    const reservation = await reservationService.createReservation(req.body, req.branchId!);
    res.status(201).json({ success: true, data: reservation });
  } catch (err) {
    next(err);
  }
}

export async function listReservations(req: Request, res: Response, next: NextFunction) {
  try {
    const dateFilter = req.query.date as string | undefined;
    const reservations = await reservationService.listReservations(req.branchId!, dateFilter);
    res.json({ success: true, data: reservations });
  } catch (err) {
    next(err);
  }
}

export async function cancelReservation(req: Request, res: Response, next: NextFunction) {
  try {
    const reservation = await reservationService.cancelReservation(req.params.id!, req.branchId!);
    res.json({ success: true, data: reservation });
  } catch (err) {
    next(err);
  }
}
