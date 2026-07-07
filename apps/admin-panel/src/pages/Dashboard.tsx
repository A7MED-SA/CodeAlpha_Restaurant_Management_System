import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../hooks/useAuth";
import { fetchOrders } from "../services/orderService";
import { fetchDailySales, fetchStockAlerts, fetchFinancialSummary, type StockAlert } from "../services/reportService";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";

function todayString() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function monthStartString() {
  const d = new Date();
  d.setDate(1);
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

  const { data: monthSummary, isLoading: monthLoading } = useQuery({
    queryKey: ["financial-summary", monthStartString(), todayString()],
    queryFn: () => fetchFinancialSummary(monthStartString(), todayString()),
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
    <div className="space-y-8 animate-reveal-up">
      <div>
        <h1 className="text-2xl font-serif font-bold text-secondary-900">Dashboard</h1>
        <p className="text-sm text-secondary-500 mt-1">Welcome back, {user?.name}</p>
        <div className="h-0.5 w-10 bg-primary-500 mt-3" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stela-card border-l-4 border-l-lapis p-6">
          <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Active Orders</p>
          {ordersLoading ? (
            <p className="text-3xl font-serif font-bold text-secondary-300 mt-2 animate-pulse">&hellip;</p>
          ) : (
            <p className="text-3xl font-serif font-bold text-secondary-900 mt-2">{activeOrders.length}</p>
          )}
          <div className="mt-3 flex gap-3 text-xs text-secondary-400">
            <span>{pendingCount} pending</span>
            <span>{preparingCount} preparing</span>
          </div>
        </div>

        <div className="stela-card border-l-4 border-l-nile-emerald p-6">
          <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Today's Sales</p>
          {salesLoading ? (
            <p className="text-3xl font-serif font-bold text-secondary-300 mt-2 animate-pulse">&hellip;</p>
          ) : dailySales ? (
            <>
              <p className="text-3xl font-serif font-bold text-secondary-900 mt-2">
                {formatCurrency(dailySales.totalSales)}
              </p>
              <p className="mt-2 text-xs text-secondary-400">{dailySales.orderCount} orders today</p>
            </>
          ) : (
            <p className="text-xl font-serif text-secondary-400 mt-2">No sales data</p>
          )}
        </div>

        <div className="stela-card border-l-4 border-l-amber-500 p-6">
          <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Month Revenue</p>
          {monthLoading ? (
            <p className="text-3xl font-serif font-bold text-secondary-300 mt-2 animate-pulse">&hellip;</p>
          ) : monthSummary ? (
            <>
              <p className="text-3xl font-serif font-bold text-secondary-900 mt-2">
                {formatCurrency(monthSummary.totalRevenue)}
              </p>
              <p className="mt-2 text-xs text-secondary-400">{monthSummary.totalOrders} orders this month</p>
            </>
          ) : (
            <p className="text-xl font-serif text-secondary-400 mt-2">No data</p>
          )}
        </div>

        <div className="stela-card border-l-4 border-l-terracotta p-6">
          <p className="text-xs font-semibold text-secondary-500 uppercase tracking-wider">Inventory Alerts</p>
          {alertsLoading ? (
            <p className="text-3xl font-serif font-bold text-secondary-300 mt-2 animate-pulse">&hellip;</p>
          ) : (
            <p className="text-3xl font-serif font-bold text-secondary-900 mt-2">{stockAlerts.length}</p>
          )}
          <p className="mt-2 text-xs text-secondary-400">items below threshold</p>
        </div>
      </div>

      {stockAlerts.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-serif font-semibold text-secondary-800">Low Stock Items</h2>
            <Badge variant="danger">{stockAlerts.length} low</Badge>
          </div>
          <div className="stela-card overflow-hidden">
            <DataTable
              columns={alertColumns}
              data={stockAlerts}
              keyExtractor={(a) => a.id}
              emptyMessage="No stock alerts"
            />
          </div>
        </div>
      )}
    </div>
  );
}
