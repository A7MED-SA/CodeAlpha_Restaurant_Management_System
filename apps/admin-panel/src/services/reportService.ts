import apiClient from "./apiClient";

export interface DailySales {
  totalSales: number;
  orderCount: number;
  averageOrderValue: number;
}

export interface TopItem {
  menuItemId: string;
  menuItemName: string;
  totalQuantitySold: number;
  totalRevenue: number;
}

export interface StockAlert {
  id: string;
  itemName: string;
  quantityInStock: number;
  reorderThreshold: number;
}

export interface BranchComparison {
  branchName: string;
  totalSales: number;
  orderCount: number;
}

export async function fetchDailySales(date?: string): Promise<DailySales> {
  const params = date ? { date } : {};
  const { data } = await apiClient.get("/reports/daily-sales", { params });
  return data.data;
}

export async function fetchTopItems(range: string = "7d"): Promise<TopItem[]> {
  const { data } = await apiClient.get("/reports/top-items", { params: { range } });
  return data.data;
}

export async function fetchStockAlerts(): Promise<StockAlert[]> {
  const { data } = await apiClient.get("/reports/stock-alerts");
  return data.data;
}

export async function fetchBranchesComparison(startDate: string, endDate: string): Promise<BranchComparison[]> {
  const { data } = await apiClient.get("/reports/branches-comparison", { params: { startDate, endDate } });
  return data.data;
}
