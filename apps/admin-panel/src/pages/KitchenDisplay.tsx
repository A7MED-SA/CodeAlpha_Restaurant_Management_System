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
  { status: "SERVED", label: "Served" },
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

  const kitchenOrders = orders.filter(o => ["PENDING", "PREPARING", "READY", "SERVED"].includes(o.status));

  function handleStatusChange(orderId: string, status: OrderStatus) {
    statusMutation.mutate({ id: orderId, status });
  }

  return (
    <div className="space-y-6 animate-reveal-up">
      <div>
        <h1 className="text-2xl font-serif font-bold text-secondary-900">Kitchen Display</h1>
        <p className="text-sm text-secondary-500 mt-1">Track and manage preparation queue</p>
        <div className="h-0.5 w-10 bg-primary-500 mt-3" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {KITCHEN_COLUMNS.map(col => {
          const colOrders = kitchenOrders.filter(o => o.status === col.status);
          return (
            <section key={col.status} className="space-y-4">
              <h2 className="text-base font-serif font-semibold text-secondary-800 border-b border-secondary-200 pb-3 flex justify-between items-center">
                <span>{col.label}</span>
                <span className="px-2 py-0.5 text-xs font-bold bg-primary-500 text-white">
                  {colOrders.length}
                </span>
              </h2>

              {isLoading ? (
                <div className="text-center py-12 text-secondary-400 text-sm animate-shimmer">Loading...</div>
              ) : colOrders.length === 0 ? (
                <div className="text-center py-12 text-secondary-400 text-sm">No orders</div>
              ) : (
                <div className="space-y-3">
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