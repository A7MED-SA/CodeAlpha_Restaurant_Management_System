import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Dashboard } from "./Dashboard";

const mockFetchOrders = vi.fn();
const mockFetchDailySales = vi.fn();
const mockFetchStockAlerts = vi.fn();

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

vi.mock("../services/orderService", () => ({
  get fetchOrders() { return mockFetchOrders; },
}));

vi.mock("../services/reportService", () => ({
  get fetchDailySales() { return mockFetchDailySales; },
  get fetchStockAlerts() { return mockFetchStockAlerts; },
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
    </QueryClientProvider>,
  );
}

describe("Dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    queryClient.clear();
  });

  function setupManager() {
    const token = createToken({
      id: "u1", role: "BRANCH_MANAGER", branchId: "b1", name: "Test Manager",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);
  }

  it("displays welcome message with user name", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([]);
    mockFetchDailySales.mockResolvedValue(null);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("Welcome back, Test Manager.")).toBeInTheDocument();
  });

  it("shows active order count with pending and preparing breakdown", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([
      { id: "o1", status: "PENDING", table: { tableNumber: 5 } },
      { id: "o2", status: "PREPARING", table: { tableNumber: 3 } },
      { id: "o3", status: "SERVED", table: { tableNumber: 7 } },
    ]);
    mockFetchDailySales.mockResolvedValue(null);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("2")).toBeInTheDocument();
    expect(screen.getByText("1 pending")).toBeInTheDocument();
    expect(screen.getByText("1 preparing")).toBeInTheDocument();
  });

  it("shows today's sales from dailySales endpoint", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([]);
    mockFetchDailySales.mockResolvedValue({
      totalSales: 1500, orderCount: 12, averageOrderValue: 125,
    });
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("EGP 1,500.00")).toBeInTheDocument();
    expect(screen.getByText("12 orders today")).toBeInTheDocument();
  });

  it("shows inventory alert count", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([]);
    mockFetchDailySales.mockResolvedValue(null);
    mockFetchStockAlerts.mockResolvedValue([
      { id: "s1", itemName: "Tomatoes", quantityInStock: 2, reorderThreshold: 10 },
    ]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("1")).toBeInTheDocument();
    expect(screen.getByText("items below threshold")).toBeInTheDocument();
  });

  it("shows low stock items table when alerts exist", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([]);
    mockFetchDailySales.mockResolvedValue(null);
    mockFetchStockAlerts.mockResolvedValue([
      { id: "s1", itemName: "Tomatoes", quantityInStock: 2, reorderThreshold: 10 },
      { id: "s2", itemName: "Cheese", quantityInStock: 5, reorderThreshold: 20 },
    ]);

    renderWithProviders(<Dashboard />);

    expect(await screen.findByText("Tomatoes")).toBeInTheDocument();
    expect(screen.getByText("Cheese")).toBeInTheDocument();
    expect(screen.getByText("Low Stock Items")).toBeInTheDocument();
  });

  it("does not show stock alerts section when no alerts", async () => {
    setupManager();
    mockFetchOrders.mockResolvedValue([]);
    mockFetchDailySales.mockResolvedValue(null);
    mockFetchStockAlerts.mockResolvedValue([]);

    renderWithProviders(<Dashboard />);

    await screen.findByText("Welcome back, Test Manager.");
    expect(screen.queryByText("Low Stock Items")).not.toBeInTheDocument();
  });
});
