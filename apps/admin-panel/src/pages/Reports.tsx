import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { useAuth } from "../hooks/useAuth";
import {
  fetchDailySales,
  fetchTopItems,
  fetchStockAlerts,
  fetchBranchesComparison,
  type StockAlert,
} from "../services/reportService";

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

export function Reports() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [range, setRange] = useState("7d");

  const { data: dailySales, isLoading: dailyLoading } = useQuery({
    queryKey: ["daily-sales", selectedDate],
    queryFn: () => fetchDailySales(selectedDate),
  });

  const { data: topItems = [], isLoading: topLoading } = useQuery({
    queryKey: ["top-items", range],
    queryFn: () => fetchTopItems(range),
  });

  const { data: stockAlerts = [], isLoading: stockLoading } = useQuery({
    queryKey: ["stock-alerts"],
    queryFn: fetchStockAlerts,
  });

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const { data: branchComparisons = [] } = useQuery({
    queryKey: ["branches-comparison", selectedDate, selectedDate],
    queryFn: () => fetchBranchesComparison(selectedDate, selectedDate),
    enabled: isSuperAdmin,
  });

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
        <h1 className="text-2xl font-bold text-secondary-900">Reports</h1>
        <p className="mt-1 text-sm text-secondary-600">View reports and analytics.</p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div>
          <label htmlFor="report-date" className="block text-sm font-medium text-secondary-700 mb-1">
            Date
          </label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>
        <div>
          <label htmlFor="item-range" className="block text-sm font-medium text-secondary-700 mb-1">
            Top Items Range
          </label>
          <select
            id="item-range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-md border border-secondary-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-semibold text-secondary-900 mb-4">Daily Sales</h2>
        {dailyLoading ? (
          <div className="text-center py-8 text-secondary-400">Loading sales data...</div>
        ) : dailySales && (dailySales.totalSales > 0 || dailySales.orderCount > 0) ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-secondary-200 bg-white p-5">
              <p className="text-sm text-secondary-500">Total Sales</p>
              <p className="text-2xl font-bold text-secondary-900 mt-1">
                {formatCurrency(dailySales.totalSales)}
              </p>
            </div>
            <div className="rounded-lg border border-secondary-200 bg-white p-5">
              <p className="text-sm text-secondary-500">Orders</p>
              <p className="text-2xl font-bold text-secondary-900 mt-1">
                {dailySales.orderCount}
              </p>
            </div>
            <div className="rounded-lg border border-secondary-200 bg-white p-5">
              <p className="text-sm text-secondary-500">Avg Order Value</p>
              <p className="text-2xl font-bold text-secondary-900 mt-1">
                {formatCurrency(dailySales.averageOrderValue)}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-secondary-200 bg-white p-8 text-center text-secondary-400">
            No data for this date
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold text-secondary-900 mb-4">Top Items</h2>
        {topLoading ? (
          <div className="text-center py-8 text-secondary-400">Loading top items...</div>
        ) : topItems.length > 0 ? (
          <div className="rounded-lg border border-secondary-200 bg-white p-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topItems} margin={{ left: 40, right: 20, top: 10, bottom: 10 }}>
                <XAxis
                  dataKey="menuItemName"
                  tick={{ fontSize: 12 }}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    name === "totalRevenue"
                      ? formatCurrency(value)
                      : value,
                    name === "totalRevenue" ? "Revenue" : "Qty Sold",
                  ]}
                />
                <Bar dataKey="totalQuantitySold" fill="#3b82f6" name="Qty Sold" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-lg border border-secondary-200 bg-white p-8 text-center text-secondary-400">
            No item data for this period
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-secondary-900">Stock Alerts</h2>
          <Badge variant="danger">{stockAlerts.length} low</Badge>
        </div>
        {stockLoading ? (
          <div className="text-center py-8 text-secondary-400">Loading stock alerts...</div>
        ) : stockAlerts.length > 0 ? (
          <div className="bg-white rounded-lg border border-secondary-200">
            <DataTable
              columns={alertColumns}
              data={stockAlerts}
              keyExtractor={(a) => a.id}
              emptyMessage="No stock alerts"
            />
          </div>
        ) : (
          <div className="rounded-lg border border-secondary-200 bg-white p-8 text-center text-secondary-400">
            All stock levels are healthy
          </div>
        )}
      </section>

      {isSuperAdmin && (
        <section>
          <h2 className="text-lg font-semibold text-secondary-900 mb-4">Branches Comparison</h2>
          {branchComparisons.length > 0 ? (
            <div className="rounded-lg border border-secondary-200 bg-white p-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={branchComparisons}
                  margin={{ left: 40, right: 20, top: 10, bottom: 10 }}
                >
                  <XAxis dataKey="branchName" tick={{ fontSize: 12 }} />
                  <YAxis />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    name === "orderCount" ? value : formatCurrency(value),
                    name === "orderCount" ? "Orders" : "Sales",
                  ]}
                />
                  <Bar dataKey="totalSales" fill="#10b981" name="Sales" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="rounded-lg border border-secondary-200 bg-white p-8 text-center text-secondary-400">
              No comparison data for this date
            </div>
          )}
        </section>
      )}
    </div>
  );
}
