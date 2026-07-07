import type { Order, OrderStatus, UserRole } from "shared-types";
import { Badge } from "../ui/Badge";

interface OrderCardProps {
  order: Order;
  userRole: UserRole;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  onCancel: (orderId: string) => void;
  onAddItems: (order: Order) => void;
  pendingStatusChange?: boolean;
  pendingCancel?: boolean;
}

const STATUS_BADGE: Record<OrderStatus, { variant: "neutral" | "warning" | "info" | "success" | "danger" }> = {
  PENDING: { variant: "warning" },
  PREPARING: { variant: "info" },
  READY: { variant: "success" },
  SERVED: { variant: "neutral" },
  PAID: { variant: "neutral" },
  CANCELLED: { variant: "danger" },
};

const STATUS_BORDER: Record<string, string> = {
  PENDING: "border-t-amber-400",
  PREPARING: "border-t-sky-400",
  READY: "border-t-emerald-400",
  SERVED: "border-t-secondary-300",
};

function timeSince(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

export function OrderCard({
  order,
  userRole,
  onStatusChange,
  onCancel,
  onAddItems,
  pendingStatusChange,
  pendingCancel,
}: OrderCardProps) {
  const total = Number(order.totalAmount);
  const badge = STATUS_BADGE[order.status];

  const canCancel =
    (userRole === "BRANCH_MANAGER" || userRole === "SUPER_ADMIN") &&
    (order.status === "PENDING" || order.status === "PREPARING");

  const canMarkServed = userRole === "WAITER" || userRole === "BRANCH_MANAGER" || userRole === "SUPER_ADMIN";
  const canAddItems = (userRole === "WAITER" || userRole === "BRANCH_MANAGER" || userRole === "SUPER_ADMIN") &&
    order.status !== "PAID" && order.status !== "CANCELLED" && order.status !== "SERVED";

  return (
    <div className={`bg-white border border-secondary-200 border-t-[3px] ${STATUS_BORDER[order.status] ?? "border-t-secondary-300"} p-4 transition-pharaoh hover:shadow-md`}>
      <div className="flex items-start justify-between mb-2">
        <div>
          <span className="text-xs text-secondary-400">Table</span>
          <span className="ml-1.5 text-lg font-serif font-bold text-secondary-900">{order.table.tableNumber}</span>
        </div>
        <Badge variant={badge.variant}>{order.status}</Badge>
      </div>

      <div className="space-y-1 mb-3 text-sm">
        {order.items.map((item, idx) => (
          <div key={item.id ?? idx} className="flex justify-between text-secondary-700">
            <span className="truncate">
              <span className="font-medium text-secondary-900">{item.quantity}x</span> {item.menuItem.name}
            </span>
            {item.notes && <span className="text-xs text-secondary-400 italic">{item.notes}</span>}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs text-secondary-400 mb-3 border-t border-secondary-100 pt-2">
        <span>{timeSince(order.createdAt)}</span>
        <span className="font-semibold text-secondary-900">EGP {total.toFixed(2)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {order.status === "PENDING" && (userRole === "KITCHEN" || userRole === "BRANCH_MANAGER" || userRole === "SUPER_ADMIN") && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "PREPARING")}
            disabled={pendingStatusChange}
            className="btn-royal text-xs py-1.5 px-3"
          >
            Start Preparing
          </button>
        )}

        {order.status === "PREPARING" && (userRole === "KITCHEN" || userRole === "BRANCH_MANAGER" || userRole === "SUPER_ADMIN") && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "READY")}
            disabled={pendingStatusChange}
            className="text-xs py-1.5 px-3 font-semibold text-white bg-nile-emerald border border-nile-emerald hover:bg-nile-emerald-light transition-pharaoh cursor-pointer disabled:opacity-50"
          >
            Mark Ready
          </button>
        )}

        {order.status === "READY" && canMarkServed && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "SERVED")}
            disabled={pendingStatusChange}
            className="btn-granite text-xs py-1.5 px-3"
          >
            Mark Served
          </button>
        )}

        {order.status === "SERVED" && canMarkServed && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "PAID")}
            disabled={pendingStatusChange}
            className="text-xs py-1.5 px-3 font-semibold text-white bg-nile-emerald border border-nile-emerald hover:bg-nile-emerald-light transition-pharaoh cursor-pointer disabled:opacity-50"
          >
            Mark Paid
          </button>
        )}

        {canAddItems && (
          <button
            type="button"
            onClick={() => onAddItems(order)}
            className="btn-ghost text-xs py-1.5 px-3"
          >
            Add Items
          </button>
        )}

        {canCancel && (
          <button
            type="button"
            onClick={() => onCancel(order.id)}
            disabled={pendingCancel}
            className="btn-danger text-xs py-1.5 px-3"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}