import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { useOrdersSocket } from "../hooks/useOrdersSocket";
import { fetchOrders, updateOrderStatus } from "../services/orderService";
import { KitchenTicketCard } from "../components/Orders/KitchenTicketCard";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import type { OrderStatus } from "shared-types";

const KITCHEN_COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: "PENDING", label: "New Orders" },
  { status: "PREPARING", label: "In Progress" },
  { status: "READY", label: "Ready for Pickup" },
];

export function KitchenDisplay() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  useOrdersSocket({ branchId: user?.branchId, token: localStorage.getItem("accessToken") });

  const { data: orders = [], isLoading } = useQuery({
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

  const kitchenOrders = orders.filter(o => ["PENDING", "PREPARING", "READY"].includes(o.status));

  function handleStatusChange(orderId: string, status: OrderStatus) {
    statusMutation.mutate({ id: orderId, status });
  }

  return (
    <div className="min-h-screen bg-secondary-50 p-8">
      <header className="mb-8">
        <h1 className="text-4xl font-bold text-secondary-900">Kitchen Display</h1>
        <p className="text-lg text-secondary-600 mt-1">Track and manage preparation queue.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {KITCHEN_COLUMNS.map(col => {
          const colOrders = kitchenOrders.filter(o => o.status === col.status);
          return (
            <section key={col.status} className="space-y-4">
              <h2 className="text-2xl font-bold text-secondary-800 border-b-2 border-secondary-300 pb-2">
                {col.label} <span className="text-secondary-500 text-xl">({colOrders.length})</span>
              </h2>

              {isLoading ? (
                <div className="text-center py-12 text-secondary-400 text-lg">Loading...</div>
              ) : colOrders.length === 0 ? (
                <div className="text-center py-12 text-secondary-400 text-lg">No orders</div>
              ) : (
                <div className="space-y-4">
                  {colOrders.map(order => (
                    <KitchenTicketCard
                      key={order.id}
                      order={order}
                      onStatusChange={handleStatusChange}
                      pending={statusMutation.isPending}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}