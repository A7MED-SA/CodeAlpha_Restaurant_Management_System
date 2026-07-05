import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Reports } from "./Reports";
import type { DailySales, TopItem, StockAlert, BranchComparison } from "../services/reportService";

vi.mock("recharts", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const MockBar = (_props: any) => null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const MockXAxis = (_props: any) => null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const MockYAxis = (_props: any) => null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const MockTooltip = (_props: any) => null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const MockBarChart = ({ children, data }: any) => (
    <div data-testid="bar-chart" data-items={JSON.stringify(data)}>
      {children}
    </div>
  );
  return {
    BarChart: MockBarChart,
    Bar: MockBar,
    XAxis: MockXAxis,
    YAxis: MockYAxis,
    Tooltip: MockTooltip,
    ResponsiveContainer: ({ children }: any) => (
      <div style={{ width: 800, height: 300 }}>{children}</div>
    ),
  };
});

const mockFetchDailySales = vi.fn();
const mockFetchTopItems = vi.fn();
const mockFetchStockAlerts = vi.fn();
const mockFetchBranchesComparison = vi.fn();

vi.mock("../services/apiClient", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { data: [] } }),
    post: vi.fn().mockResolvedValue({ data: { data: { accessToken: "tok" } } }),
    put: vi.fn(),
    patch: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

vi.mock("../services/reportService", () => ({
  get fetchDailySales() { return mockFetchDailySales; },
  get fetchTopItems() { return mockFetchTopItems; },
  get fetchStockAlerts() { return mockFetchStockAlerts; },
  get fetchBranchesComparison() { return mockFetchBranchesComparison; },
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

function createToken(payload: Record<string, unknown>) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

function renderWithProviders(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const sampleDailySales: DailySales = {
  totalSales: 1250.5,
  orderCount: 15,
  averageOrderValue: 83.37,
};

const sampleTopItems: TopItem[] = [
  { menuItemId: "m1", menuItemName: "Margherita Pizza", totalQuantitySold: 25, totalRevenue: 625 },
  { menuItemId: "m2", menuItemName: "Pepperoni Pizza", totalQuantitySold: 18, totalRevenue: 540 },
  { menuItemId: "m3", menuItemName: "Caesar Salad", totalQuantitySold: 12, totalRevenue: 180 },
];

const sampleStockAlerts: StockAlert[] = [
  { id: "i1", itemName: "Tomato Sauce", quantityInStock: 2, reorderThreshold: 10 },
  { id: "i2", itemName: "Mozzarella Cheese", quantityInStock: 1, reorderThreshold: 5 },
];

const sampleBranchComparisons: BranchComparison[] = [
  { branchName: "Downtown", totalSales: 3000, orderCount: 40 },
  { branchName: "Uptown", totalSales: 2000, orderCount: 25 },
];

describe("Reports Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders daily sales summary cards with data", async () => {
    const token = createToken({
      id: "u1", role: "SUPER_ADMIN", branchId: "b1", name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue(sampleDailySales);
    mockFetchTopItems.mockResolvedValue([]);
    mockFetchStockAlerts.mockResolvedValue([]);
    mockFetchBranchesComparison.mockResolvedValue([]);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByText("EGP 1,250.50")).toBeInTheDocument();
    });
    expect(screen.getByText("15")).toBeInTheDocument();
    expect(screen.getByText("EGP 83.37")).toBeInTheDocument();
  });

  it("shows no data placeholder when daily sales are empty", async () => {
    const token = createToken({
      id: "u1", role: "BRANCH_MANAGER", branchId: "b1", name: "Manager",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue({ totalSales: 0, orderCount: 0, averageOrderValue: 0 });
    mockFetchTopItems.mockResolvedValue([]);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByText("No data for this date")).toBeInTheDocument();
    });
  });

  it("renders top items bar chart", async () => {
    const token = createToken({
      id: "u1", role: "BRANCH_MANAGER", branchId: "b1", name: "Manager",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue({ totalSales: 0, orderCount: 0, averageOrderValue: 0 });
    mockFetchTopItems.mockResolvedValue(sampleTopItems);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    });

    const chart = screen.getByTestId("bar-chart");
    const items = JSON.parse(chart.getAttribute("data-items")!);
    expect(items).toHaveLength(3);
    expect(items[0].menuItemName).toBe("Margherita Pizza");
  });

  it("renders stock alerts table with red highlights", async () => {
    const token = createToken({
      id: "u1", role: "BRANCH_MANAGER", branchId: "b1", name: "Manager",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue({ totalSales: 0, orderCount: 0, averageOrderValue: 0 });
    mockFetchTopItems.mockResolvedValue([]);
    mockFetchStockAlerts.mockResolvedValue(sampleStockAlerts);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByText("Tomato Sauce")).toBeInTheDocument();
    });
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();

    const lowStockValues = screen.getAllByText(/^(1|2)$/);
    lowStockValues.forEach((el) => {
      expect(el.className).toContain("text-red-600");
    });
  });

  it("hides branches comparison for BRANCH_MANAGER", async () => {
    const token = createToken({
      id: "u1", role: "BRANCH_MANAGER", branchId: "b1", name: "Manager",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue({ totalSales: 0, orderCount: 0, averageOrderValue: 0 });
    mockFetchTopItems.mockResolvedValue([]);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByText("Stock Alerts")).toBeInTheDocument();
    });

    expect(screen.queryByText("Branches Comparison")).not.toBeInTheDocument();
  });

  it("shows branches comparison for SUPER_ADMIN", async () => {
    const token = createToken({
      id: "u1", role: "SUPER_ADMIN", branchId: "b1", name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchDailySales.mockResolvedValue({ totalSales: 0, orderCount: 0, averageOrderValue: 0 });
    mockFetchTopItems.mockResolvedValue([]);
    mockFetchStockAlerts.mockResolvedValue([]);
    mockFetchBranchesComparison.mockResolvedValue(sampleBranchComparisons);

    renderWithProviders(<Reports />);

    await waitFor(() => {
      expect(screen.getByText("Branches Comparison")).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    });

    const chart = screen.getByTestId("bar-chart");
    const items = JSON.parse(chart.getAttribute("data-items")!);
    expect(items).toHaveLength(2);
    expect(items[0].branchName).toBe("Downtown");
    expect(items[1].branchName).toBe("Uptown");
  });
});
