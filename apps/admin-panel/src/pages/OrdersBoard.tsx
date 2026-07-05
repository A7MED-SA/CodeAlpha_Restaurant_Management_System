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
  { status: "PENDING", label: "Pending", color: "bg-yellow-50 border-yellow-200" },
  { status: "PREPARING", label: "Preparing", color: "bg-blue-50 border-blue-200" },
  { status: "READY", label: "Ready", color: "bg-green-50 border-green-200" },
  { status: "SERVED", label: "Served", color: "bg-secondary-50 border-secondary-200" },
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
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Orders Board</h1>
          <p className="mt-1 text-sm text-secondary-600">Track orders through preparation stages.</p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="px-4 py-2 text-sm font-medium text-secondary-700 bg-white border border-secondary-200 rounded-lg hover:bg-secondary-50 transition-colors disabled:opacity-50"
        >
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {isError && (
        <div className="mb-4 p-3 text-sm text-red-600 bg-red-50 rounded-md" role="alert">
          Connection lost. Showing last known state. Retrying...
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {KANBAN_COLUMNS.map(col => {
          const colOrders = activeOrders.filter(o => o.status === col.status);
          return (
            <div key={col.status} className={`rounded-lg border ${col.color} p-4 flex flex-col min-h-[300px]`}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-secondary-700 uppercase tracking-wide">{col.label}</h2>
                <span className="px-2 py-0.5 text-xs font-medium text-secondary-600 bg-white rounded-full">{colOrders.length}</span>
              </div>

              <div className="flex-1 space-y-3">
                {isLoading && (
                  <div className="text-center py-8 text-secondary-400 text-sm">Loading...</div>
                )}
                {!isLoading && colOrders.length === 0 && (
                  <div className="text-center py-8 text-secondary-400 text-sm">No orders</div>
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
          <p className="text-secondary-700 mb-4">Are you sure you want to cancel this order? Inventory will be restocked.</p>
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="px-4 py-2 text-sm font-medium text-secondary-700 bg-secondary-100 rounded-lg hover:bg-secondary-200 transition-colors"
            >
              Keep Order
            </button>
            <button
              type="button"
              onClick={confirmCancel}
              disabled={cancelMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Cancel Order"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}