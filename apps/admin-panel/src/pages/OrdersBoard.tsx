import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { useOrdersSocket } from "../hooks/useOrdersSocket";
import { fetchOrders, updateOrderStatus, cancelOrder } from "../services/orderService";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import { OrderCard } from "../components/Orders/OrderCard";
import { AddItemsModal } from "../components/Orders/AddItemsModal";
import { Modal } from "../components/ui/Modal";
import type { Order, OrderStatus } from "shared-types";

const KANBAN_COLUMNS: { status: OrderStatus; label: string; color: string }[] = [
  { status: "PENDING", label: "Pending", color: "bg-amber-50/50 border border-amber-100" },
  { status: "PREPARING", label: "Preparing", color: "bg-sky-50/50 border border-sky-100" },
  { status: "READY", label: "Ready", color: "bg-emerald-50/50 border border-emerald-100" },
  { status: "SERVED", label: "Served", color: "bg-secondary-50 border border-secondary-100" },
];

export function OrdersBoard() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [addItemsOrder, setAddItemsOrder] = useState<Order | null>(null);

  useOrdersSocket({ branchId: user?.branchId, token: localStorage.getItem("accessToken") });

  const { data: orders = [], isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["orders"],
    queryFn: () => fetchOrders(),
    refetchInterval: 60000,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => updateOrderStatus(id, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["orders"] }),
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => cancelOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      setCancelTarget(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const activeOrders = orders.filter(o => ["PENDING", "PREPARING", "READY", "SERVED"].includes(o.status));

  function handleStatusChange(orderId: string, status: OrderStatus) {
    statusMutation.mutate({ id: orderId, status });
  }

  function handleCancel(orderId: string) {
    setCancelTarget(orderId);
  }

  function confirmCancel() {
    if (cancelTarget) cancelMutation.mutate(cancelTarget);
  }

  return (
    <div className="space-y-6 animate-reveal-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Orders Board</h1>
          <p className="text-sm text-secondary-500 mt-1">Track orders through preparation stages</p>
          <div className="h-0.5 w-10 bg-primary-500 mt-3" />
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn-ghost cursor-pointer"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {isError && (
        <div className="border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
          Connection lost. Showing last known state. Retrying...
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {KANBAN_COLUMNS.map(col => {
          const colOrders = activeOrders.filter(o => o.status === col.status);
          return (
            <div key={col.status} className={`${col.color} p-4 flex flex-col min-h-[350px]`}>
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-secondary-200/50">
                <h2 className="text-sm font-serif font-semibold text-secondary-800">{col.label}</h2>
                <span className="px-2 py-0.5 text-xs font-bold text-white bg-secondary-800">
                  {colOrders.length}
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[600px]">
                {isLoading && (
                  <div className="text-center py-12 text-secondary-400 text-sm animate-shimmer">Loading...</div>
                )}
                {!isLoading && colOrders.length === 0 && (
                  <div className="text-center py-12 text-secondary-400 text-sm">No orders</div>
                )}
                {colOrders.map(order => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    userRole={user!.role}
                    onStatusChange={handleStatusChange}
                    onCancel={handleCancel}
                    onAddItems={setAddItemsOrder}
                    pendingStatusChange={statusMutation.isPending}
                    pendingCancel={cancelMutation.isPending}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {addItemsOrder && (
        <AddItemsModal
          order={addItemsOrder}
          onSuccess={() => setAddItemsOrder(null)}
          onCancel={() => setAddItemsOrder(null)}
        />
      )}

      {cancelTarget && (
        <Modal isOpen={true} onClose={() => setCancelTarget(null)} title="Cancel Order">
          <p className="text-secondary-600 mb-5">Are you sure you want to cancel this order? Inventory will be automatically restocked.</p>
          <div className="flex gap-3 justify-end">
            <button type="button" onClick={() => setCancelTarget(null)} className="btn-ghost cursor-pointer">
              Keep Order
            </button>
            <button
              type="button"
              onClick={confirmCancel}
              disabled={cancelMutation.isPending}
              className="btn-danger cursor-pointer"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Order"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}