import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { useAuth } from "../hooks/useAuth";
import {
  fetchDailySales,
  fetchTopItems,
  fetchStockAlerts,
  fetchBranchesComparison,
  fetchFinancialSummary,
  type StockAlert,
} from "../services/reportService";

function todayString() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function thirtyDaysAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().slice(0, 10);
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    minimumFractionDigits: 2,
  }).format(n);
}

const chartTooltipStyle = {
  contentStyle: {
    background: "#1a1a1a",
    border: "1px solid #3d3427",
    borderRadius: 0,
    fontSize: "12px",
    color: "#eecfa2",
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
  },
  labelStyle: { color: "#c5a059", fontWeight: 600, fontSize: "11px" },
  itemStyle: { color: "#eecfa2" },
};

const chartGridStyle = { strokeDasharray: "3 3", stroke: "#e8d8c8", strokeOpacity: 0.6 };
const chartAxisTick = { fontSize: 11, fill: "#5f5e5e" };

export function Reports() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(todayString());
  const [range, setRange] = useState("7d");

  const [finStartDate, setFinStartDate] = useState(thirtyDaysAgo());
  const [finEndDate, setFinEndDate] = useState(todayString());

  const [compStartDate, setCompStartDate] = useState(todayString());
  const [compEndDate, setCompEndDate] = useState(todayString());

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

  const { data: financialSummary, isLoading: finLoading } = useQuery({
    queryKey: ["financial-summary", finStartDate, finEndDate],
    queryFn: () => fetchFinancialSummary(finStartDate, finEndDate),
  });

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const { data: branchComparisons = [], isLoading: compLoading } = useQuery({
    queryKey: ["branches-comparison", compStartDate, compEndDate],
    queryFn: () => fetchBranchesComparison(compStartDate, compEndDate),
    enabled: isSuperAdmin,
  });

  const alertColumns: Column<StockAlert>[] = [
    { key: "itemName", header: "Item" },
    {
      key: "quantityInStock",
      header: "In Stock",
      render: (alert) => (
        <span className="text-crimson font-semibold">
          {alert.quantityInStock}
        </span>
      ),
    },
    { key: "reorderThreshold", header: "Threshold" },
  ];

  return (
    <div className="space-y-10 animate-reveal-up">
      <div>
        <div className="flex items-center gap-3 mb-1">
          <svg className="w-6 h-6 text-primary-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M7 16l4-6 4 4 5-8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Financial Reports</h1>
        </div>
        <p className="text-sm text-secondary-400 mt-1 ml-9">Revenue analytics, inventory alerts, and branch performance</p>
        <div className="h-0.5 w-16 bg-primary-500 mt-3 ml-9 animate-gold-line" />
      </div>

      <section className="animate-reveal-up delay-100">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-6 bg-lapis" />
          <h2 className="text-lg font-serif font-bold text-secondary-900">Earnings Summary</h2>
        </div>
        <div className="flex flex-wrap items-end gap-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">From</label>
            <input type="date" value={finStartDate} onChange={(e) => setFinStartDate(e.target.value)} className="px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">To</label>
            <input type="date" value={finEndDate} onChange={(e) => setFinEndDate(e.target.value)} className="px-3 py-2 text-sm" />
          </div>
        </div>
        {finLoading ? (
          <div className="text-center py-16 text-secondary-400 text-sm">
            <div className="w-8 h-8 border-2 border-primary-300 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            Loading earnings...
          </div>
        ) : financialSummary && financialSummary.totalOrders > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8 stagger-children">
              <div className="stat-card accent-lapis p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Total Revenue</p>
                    <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                      {formatCurrency(financialSummary.totalRevenue)}
                    </p>
                  </div>
                  <svg className="w-10 h-10 text-lapis/10" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.56 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"/>
                  </svg>
                </div>
              </div>
              <div className="stat-card accent-emerald p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Total Orders</p>
                    <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                      {financialSummary.totalOrders}
                    </p>
                  </div>
                  <svg className="w-10 h-10 text-nile-emerald/10" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                  </svg>
                </div>
              </div>
              <div className="stat-card accent-terracotta p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Avg Order Value</p>
                    <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                      {formatCurrency(financialSummary.averageOrderValue)}
                    </p>
                  </div>
                  <svg className="w-10 h-10 text-terracotta/10" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/>
                  </svg>
                </div>
              </div>
            </div>
            {financialSummary.dailyBreakdown.length > 0 && (
              <div className="chart-container">
                <h3 className="text-sm font-semibold text-secondary-600 mb-4">Daily Revenue Trend</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={financialSummary.dailyBreakdown} margin={{ left: 40, right: 20, top: 10, bottom: 10 }}>
                    <CartesianGrid {...chartGridStyle} />
                    <XAxis dataKey="date" tick={chartAxisTick} />
                    <YAxis tick={chartAxisTick} />
                    <Tooltip formatter={(value: any) => formatCurrency(value)} {...chartTooltipStyle} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#00796b" strokeWidth={2} name="Revenue" dot={{ r: 3, fill: "#00796b" }} activeDot={{ r: 5, stroke: "#d4af37", strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            {financialSummary.topItems.length > 0 && (
              <div className="chart-container mt-6">
                <h3 className="text-sm font-semibold text-secondary-600 mb-4">Top Items by Revenue</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={financialSummary.topItems} margin={{ left: 40, right: 20, top: 10, bottom: 10 }}>
                    <CartesianGrid {...chartGridStyle} />
                    <XAxis dataKey="menuItemName" tick={chartAxisTick} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={chartAxisTick} />
                    <Tooltip formatter={(value: any, name: any) => [name === "totalRevenue" ? formatCurrency(value) : value, name === "totalRevenue" ? "Revenue" : "Qty"]} {...chartTooltipStyle} />
                    <Bar dataKey="totalRevenue" fill="#d4af37" name="Revenue" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        ) : (
          <div className="stat-card accent-lapis p-10 text-center text-secondary-400 text-sm">
            No earnings data for this period
          </div>
        )}
      </section>

      <div className="section-divider">
        <div className="section-divider-diamond" />
      </div>

      <section className="animate-reveal-up delay-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-6 bg-nile-emerald" />
          <h2 className="text-lg font-serif font-bold text-secondary-900">Daily Sales</h2>
        </div>
        <div className="flex flex-wrap items-end gap-6 mb-6">
          <div>
            <label htmlFor="report-date" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
              Date
            </label>
            <input
              id="report-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="item-range" className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">
              Top Items Range
            </label>
            <select
              id="item-range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="px-3 py-2 text-sm"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
        </div>
        {dailyLoading ? (
          <div className="text-center py-16 text-secondary-400 text-sm">
            <div className="w-8 h-8 border-2 border-primary-300 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            Loading sales data...
          </div>
        ) : dailySales && (dailySales.totalSales > 0 || dailySales.orderCount > 0) ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 stagger-children">
            <div className="stat-card accent-lapis p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Total Sales</p>
                  <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                    {formatCurrency(dailySales.totalSales)}
                  </p>
                </div>
                <svg className="w-10 h-10 text-lapis/10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V20h-2.67v-1.93c-1.71-.36-3.16-1.46-3.27-3.4h1.96c.1 1.05.82 1.87 2.65 1.87 1.96 0 2.4-.98 2.4-1.59 0-.83-.44-1.61-2.67-2.14-2.48-.6-4.18-1.62-4.18-3.67 0-1.72 1.39-2.84 3.11-3.21V4h2.67v1.95c1.86.45 2.79 1.86 2.85 3.39H14.3c-.05-1.11-.64-1.87-2.22-1.87-1.5 0-2.4.68-2.4 1.64 0 .84.65 1.39 2.67 1.94s4.18 1.36 4.18 3.85c0 1.89-1.44 2.98-3.12 3.19z"/>
                </svg>
              </div>
            </div>
            <div className="stat-card accent-emerald p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Orders</p>
                  <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                    {dailySales.orderCount}
                  </p>
                </div>
                <svg className="w-10 h-10 text-nile-emerald/10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
                </svg>
              </div>
            </div>
            <div className="stat-card accent-terracotta p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold text-secondary-400 uppercase tracking-wider">Avg Order Value</p>
                  <p className="text-3xl font-serif font-bold text-secondary-900 mt-2" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.06)" }}>
                    {formatCurrency(dailySales.averageOrderValue)}
                  </p>
                </div>
                <svg className="w-10 h-10 text-terracotta/10" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/>
                </svg>
              </div>
            </div>
          </div>
        ) : (
          <div className="stat-card accent-emerald p-10 text-center text-secondary-400 text-sm">
            No data for this date
          </div>
        )}
      </section>

      <div className="section-divider">
        <div className="section-divider-diamond" />
      </div>

      <section className="animate-reveal-up delay-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-1 h-6 bg-primary-500" />
          <h2 className="text-lg font-serif font-bold text-secondary-900">Top Items</h2>
        </div>
        {topLoading ? (
          <div className="text-center py-16 text-secondary-400 text-sm">
            <div className="w-8 h-8 border-2 border-primary-300 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            Loading top items...
          </div>
        ) : topItems.length > 0 ? (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topItems} margin={{ left: 40, right: 20, top: 10, bottom: 10 }}>
                <CartesianGrid {...chartGridStyle} />
                <XAxis
                  dataKey="menuItemName"
                  tick={{ ...chartAxisTick, fontWeight: 600 }}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={chartAxisTick} />
                <Tooltip
                  formatter={(value: any, name: any) => [
                    name === "totalRevenue"
                      ? formatCurrency(value)
                      : value,
                    name === "totalRevenue" ? "Revenue" : "Qty Sold",
                  ]}
                  {...chartTooltipStyle}
                />
                <Bar dataKey="totalQuantitySold" fill="#d4af37" name="Qty Sold" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="stat-card accent-gold p-10 text-center text-secondary-400 text-sm">
            No item data for this period
          </div>
        )}
      </section>

      <div className="section-divider">
        <div className="section-divider-diamond" />
      </div>

      <section className="animate-reveal-up delay-300">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-1 h-6 bg-crimson" />
            <h2 className="text-lg font-serif font-bold text-secondary-900">Stock Alerts</h2>
            <div className="flex items-center gap-2">
              <span className="pulse-dot" />
              <Badge variant="danger">{stockAlerts.length} low</Badge>
            </div>
          </div>
        </div>
        {stockLoading ? (
          <div className="text-center py-16 text-secondary-400 text-sm">
            <div className="w-8 h-8 border-2 border-primary-300 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
            Loading stock alerts...
          </div>
        ) : stockAlerts.length > 0 ? (
          <div className="stela-card overflow-hidden" style={{ borderTop: "2px solid var(--color-crimson)" }}>
            <DataTable
              columns={alertColumns}
              data={stockAlerts}
              keyExtractor={(a) => a.id}
              emptyMessage="No stock alerts"
            />
          </div>
        ) : (
          <div className="stat-card accent-emerald p-10 text-center text-secondary-400 text-sm">
            All stock levels are healthy
          </div>
        )}
      </section>

      {isSuperAdmin && (
        <>
          <div className="section-divider">
            <div className="section-divider-diamond" />
          </div>

          <section className="animate-reveal-up delay-300">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-1 h-6 bg-nile-emerald" />
              <h2 className="text-lg font-serif font-bold text-secondary-900">Branches Comparison</h2>
            </div>
            <div className="flex flex-wrap items-end gap-4 mb-6">
              <div>
                <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">From</label>
                <input type="date" value={compStartDate} onChange={(e) => setCompStartDate(e.target.value)} className="px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-1">To</label>
                <input type="date" value={compEndDate} onChange={(e) => setCompEndDate(e.target.value)} className="px-3 py-2 text-sm" />
              </div>
            </div>
            {compLoading ? (
              <div className="text-center py-16 text-secondary-400 text-sm">
                <div className="w-8 h-8 border-2 border-primary-300 border-t-primary-500 rounded-full animate-spin mx-auto mb-3" />
                Loading comparison...
              </div>
            ) : branchComparisons.length > 0 ? (
              <div className="chart-container" style={{ borderTopColor: "#00796b" }}>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={branchComparisons}
                    margin={{ left: 40, right: 20, top: 10, bottom: 10 }}
                  >
                    <CartesianGrid {...chartGridStyle} />
                    <XAxis dataKey="branchName" tick={{ ...chartAxisTick, fontWeight: 600 }} />
                    <YAxis tick={chartAxisTick} />
                    <Tooltip
                      formatter={(value: any, name: any) => [
                        name === "orderCount" ? value : formatCurrency(value),
                        name === "orderCount" ? "Orders" : "Sales",
                      ]}
                      {...chartTooltipStyle}
                    />
                    <Bar dataKey="totalSales" fill="#00796b" name="Sales" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="stat-card accent-emerald p-10 text-center text-secondary-400 text-sm">
                No comparison data for this period
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
