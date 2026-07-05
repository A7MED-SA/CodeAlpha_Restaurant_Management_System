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
      className={`bg-white border-2 rounded-lg p-6 shadow-md ${
        isUrgent ? "border-red-400" : "border-secondary-200"
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-sm text-secondary-500">Order #</span>
          <span className="ml-1 text-base font-medium text-secondary-700">{order.id.slice(0, 8)}</span>
        </div>
        <span
          className={`px-3 py-1 rounded-md text-sm font-medium ${
            isUrgent ? "bg-red-100 text-red-800" : "bg-secondary-100 text-secondary-700"
          }`}
        >
          {elapsed}
        </span>
      </div>

      <div className="mb-4">
        <span className="text-secondary-500 text-lg">Table</span>
        <span className="ml-2 text-4xl font-bold text-secondary-900">{order.table.tableNumber}</span>
      </div>

      <div className="space-y-2 mb-4">
        {order.items.map((item, idx) => (
          <div key={item.id ?? idx} className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-secondary-900">{item.quantity}x</span>
            <span className="text-xl text-secondary-700">{item.menuItem.name}</span>
            {item.notes && <span className="text-base text-secondary-400 italic">— {item.notes}</span>}
          </div>
        ))}
      </div>

      <div className="flex gap-3 pt-4 border-t">
        {order.status === "PENDING" && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "PREPARING")}
            disabled={pending}
            className="flex-1 px-4 py-3 text-lg font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            Start Preparing
          </button>
        )}
        {order.status === "PREPARING" && (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "READY")}
            disabled={pending}
            className="flex-1 px-4 py-3 text-lg font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            Mark Ready
          </button>
        )}
        {order.status === "READY" && (
          <div className="flex-1 px-4 py-3 text-lg font-semibold text-green-700 bg-green-50 rounded-lg text-center">
            Ready for pickup
          </div>
        )}
      </div>
    </div>
  );
}