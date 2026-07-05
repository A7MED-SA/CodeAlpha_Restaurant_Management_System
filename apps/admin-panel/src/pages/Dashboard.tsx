import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { fetchOrders } from "../services/orderService";
import { fetchDailySales, fetchStockAlerts, type StockAlert } from "../services/reportService";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";

function todayString() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
  }).format(n);
}

export function Dashboard() {
  const { user } = useAuth();

  const { data: allOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: () => fetchOrders(),
    refetchInterval: 30_000,
  });

  const { data: dailySales, isLoading: salesLoading } = useQuery({
    queryKey: ["daily-sales", todayString()],
    queryFn: () => fetchDailySales(todayString()),
  });

  const { data: stockAlerts = [], isLoading: alertsLoading } = useQuery({
    queryKey: ["stock-alerts"],
    queryFn: fetchStockAlerts,
  });

  const activeOrders = allOrders.filter(
    (o) => o.status === "PENDING" || o.status === "PREPARING",
  );
  const pendingCount = allOrders.filter((o) => o.status === "PENDING").length;
  const preparingCount = allOrders.filter((o) => o.status === "PREPARING").length;

  const alertColumns: Column<StockAlert>[] = [
    { key: "itemName", header: "Item" },
    {
      key: "quantityInStock",
      header: "In Stock",
      render: (alert) => (
        <span className="text-red-600 font-semibold">
          {alert.quantityInStock}
        </span>
      ),
    },
    { key: "reorderThreshold", header: "Threshold" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">Dashboard</h1>
        <p className="mt-1 text-sm text-secondary-600">
          Welcome back, {user?.name}.
        </p>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-secondary-900 mb-4">Today's Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-secondary-200 bg-white p-5">
            <p className="text-sm text-secondary-500">Active Orders</p>
            {ordersLoading ? (
              <p className="text-2xl font-bold text-secondary-300 mt-1 animate-pulse">
                &hellip;
              </p>
            ) : (
              <p className="text-2xl font-bold text-secondary-900 mt-1">
                {activeOrders.length}
              </p>
            )}
            <div className="mt-1 flex gap-3 text-xs text-secondary-500">
              <span>{pendingCount} pending</span>
              <span>{preparingCount} preparing</span>
            </div>
          </div>
          <div className="rounded-lg border border-secondary-200 bg-white p-5">
            <p className="text-sm text-secondary-500">Today's Sales</p>
            {salesLoading ? (
              <p className="text-2xl font-bold text-secondary-300 mt-1 animate-pulse">
                &hellip;
              </p>
            ) : dailySales ? (
              <>
                <p className="text-2xl font-bold text-secondary-900 mt-1">
                  {formatCurrency(dailySales.totalSales)}
                </p>
                <p className="mt-1 text-xs text-secondary-500">
                  {dailySales.orderCount} orders today
                </p>
              </>
            ) : (
              <p className="text-2xl font-bold text-secondary-300 mt-1">No data</p>
            )}
          </div>
          <div className="rounded-lg border border-secondary-200 bg-white p-5">
            <p className="text-sm text-secondary-500">Inventory Alerts</p>
            {alertsLoading ? (
              <p className="text-2xl font-bold text-secondary-300 mt-1 animate-pulse">
                &hellip;
              </p>
            ) : (
              <p className="text-2xl font-bold text-secondary-900 mt-1">
                {stockAlerts.length}
              </p>
            )}
            <p className="mt-1 text-xs text-secondary-500">items below threshold</p>
          </div>
        </div>
      </section>

      {stockAlerts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900">Low Stock Items</h2>
            <Badge variant="danger">{stockAlerts.length} low</Badge>
          </div>
          <div className="bg-white rounded-lg border border-secondary-200">
            <DataTable
              columns={alertColumns}
              data={stockAlerts}
              keyExtractor={(a) => a.id}
              emptyMessage="No stock alerts"
            />
          </div>
        </section>
      )}
    </div>
  );
}
