import { useState, useEffect } from "react";
import type { Order, OrderStatus } from "shared-types";

interface KitchenTicketCardProps {
  order: Order;
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  pending?: boolean;
}

function useElapsed(createdAt: string) {
  const [, force] = useState(0);
  useEffect(() => {
    const id = setInterval(() => force(n => n + 1), 60000);
    return () => clearInterval(id);
  }, []);
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function KitchenTicketCard({ order, onStatusChange, pending }: KitchenTicketCardProps) {
  const elapsed = useElapsed(order.createdAt);
  const isUrgent = Date.now() - new Date(order.createdAt).getTime() > 15 * 60000;

  return (
    <div
      className={`bg-white border p-5 transition-pharaoh ${
        isUrgent
          ? "border-secondary-200 border-l-4 border-l-red-500 shadow-md"
          : "border-secondary-200 border-l-4 border-l-primary-400 hover:shadow-md"
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-secondary-400 font-mono">#{order.id.slice(0, 8)}</span>
        <span
          className={`px-2 py-0.5 text-xs font-semibold ${
            isUrgent ? "text-red-600 bg-red-50" : "text-secondary-500 bg-secondary-50"
          }`}
        >
          {elapsed}
        </span>
      </div>

      <div className="mb-4">
        <span className="text-xs text-secondary-400">Table</span>
        <span className="ml-2 text-2xl font-serif font-bold text-secondary-900">{order.table.tableNumber}</span>
      </div>

      <div className="space-y-2 mb-4">
        {order.items.map((item, idx) => (
          <div key={item.id ?? idx} className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-secondary-900">{item.quantity}x</span>
            <span className="text-sm text-secondary-700">{item.menuItem.name}</span>
            {item.notes && <span className="text-xs text-secondary-400 italic">— {item.notes}</span>}
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-secondary-100">
        {order.status === "PENDING" && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "PREPARING")}
            disabled={pending}
            className="btn-royal w-full py-2 text-xs"
          >
            Start Preparing
          </button>
        )}
        {order.status === "PREPARING" && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "READY")}
            disabled={pending}
            className="w-full py-2 text-xs font-semibold text-white bg-nile-emerald border border-nile-emerald hover:bg-nile-emerald-light transition-pharaoh cursor-pointer disabled:opacity-50"
          >
            Mark Ready
          </button>
        )}
        {order.status === "READY" && (
          <div className="text-center text-xs font-semibold text-emerald-600 bg-emerald-50 py-2 border border-emerald-200">
            Ready for pickup
          </div>
        )}
      </div>
    </div>
  );
}