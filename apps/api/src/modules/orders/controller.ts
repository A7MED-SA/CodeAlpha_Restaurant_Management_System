import { Request, Response, NextFunction } from "express";
import * as orderService from "./service";
import { getIO } from "../../sockets";

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const { order, lowStockItems } = await orderService.createOrder(
      req.branchId!,
      req.body,
      req.user?.id,
    );

    getIO().to(`branch:${req.branchId!}:kitchen`).emit("order:new", {
      orderId: order.id,
      tableNumber: order.table.tableNumber,
      items: order.items.map((i: any) => ({ menuItemName: i.menuItem.name, quantity: i.quantity })),
      status: order.status,
    });

    for (const item of lowStockItems) {
      getIO().to(`branch:${req.branchId!}:admin`).emit("inventory:lowStock", item);
    }

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function listOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const statusFilter = req.query.status as string | undefined;
    const orders = await orderService.listOrders(req.branchId!, statusFilter);
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getOrder(req.params.id!, req.branchId!);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.updateOrderStatus(
      req.params.id!,
      req.body.status,
      req.user!.role,
      req.branchId!,
    );

    getIO().to(`branch:${req.branchId!}:waiters`).emit("order:statusUpdated", {
      orderId: order.id,
      newStatus: order.status,
      tableNumber: order.table.tableNumber,
    });
    getIO().to(`branch:${req.branchId!}:kitchen`).emit("order:statusUpdated", {
      orderId: order.id,
      newStatus: order.status,
      tableNumber: order.table.tableNumber,
    });

    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function addItemsToOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.addItemsToOrder(
      req.params.id!,
      req.body,
      req.branchId!,
    );
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.cancelOrder(
      req.params.id!,
      req.user!.role,
      req.branchId!,
    );
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}
