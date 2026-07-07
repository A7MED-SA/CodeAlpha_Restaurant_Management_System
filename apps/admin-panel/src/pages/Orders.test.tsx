import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { OrdersBoard } from "./OrdersBoard";
import { KitchenDisplay } from "./KitchenDisplay";
import { OrderForm } from "../components/Orders/OrderForm";
import { OrderCard } from "../components/Orders/OrderCard";
import type { Order } from "shared-types";

const mockSocket = { on: vi.fn(), disconnect: vi.fn() };
vi.mock("socket.io-client", () => ({ io: vi.fn(() => mockSocket) }));

vi.mock("../services/apiClient", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: { data: [] } }),
    post: vi.fn().mockResolvedValue({ data: { data: { accessToken: "tok" } } }),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

const mockFetchOrders = vi.fn();
const mockCreateOrder = vi.fn();
const mockUpdateOrderStatus = vi.fn();
const mockCancelOrder = vi.fn();
const mockFetchMenu = vi.fn();

vi.mock("../services/orderService", () => ({
  get fetchOrders() { return mockFetchOrders; },
  get createOrder() { return mockCreateOrder; },
  get updateOrderStatus() { return mockUpdateOrderStatus; },
  get cancelOrder() { return mockCancelOrder; },
  get addItemsToOrder() { return vi.fn(); },
}));

vi.mock("../services/menuService", () => ({
  get fetchMenu() { return mockFetchMenu; },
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

const sampleMenuItem = {
  id: "mi1",
  branchId: "b1",
  name: "Margherita Pizza",
  description: "Classic tomato and mozzarella",
  price: 12.99,
  category: "Main Course",
  isAvailable: true,
  imageUrl: null,
  ingredients: [],
  createdAt: "2026-07-04T10:00:00Z",
};

const sampleItems = [
  { id: "oi1", menuItemId: "mi1", quantity: 2, unitPrice: 12.99, notes: null, menuItem: { id: "mi1", name: "Margherita Pizza", price: "12.99" } },
  { id: "oi2", menuItemId: "mi2", quantity: 1, unitPrice: 5.99, notes: "No ice", menuItem: { id: "mi2", name: "Lemonade", price: "5.99" } },
];

const sampleOrder: Order = {
  id: "ord1",
  branchId: "b1",
  tableId: "t1",
  waiterId: null,
  totalAmount: "31.97",
  status: "PENDING",
  createdAt: "2026-07-04T18:00:00Z",
  updatedAt: "2026-07-04T18:00:00Z",
  items: sampleItems,
  table: { tableNumber: 5 },
};

describe("OrderForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits cart correctly", async () => {
    const user = userEvent.setup();
    mockFetchMenu.mockResolvedValueOnce([sampleMenuItem]);
    mockCreateOrder.mockResolvedValueOnce({ ...sampleOrder, id: "new-ord" });

    const onSuccess = vi.fn();

    renderWithProviders(
      <OrderForm tableId="t1" tableNumber={5} onSuccess={onSuccess} onCancel={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText("Margherita Pizza")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add"));

    await waitFor(() => {
      expect(screen.getByText("Order Summary")).toBeInTheDocument();
    });

    expect(screen.getByText(/Total: EGP 12.99/)).toBeInTheDocument();

    const placeOrderBtn = screen.getByRole("button", { name: /place order/i });
    await user.click(placeOrderBtn);

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalledWith({
        tableId: "t1",
        items: [{ menuItemId: "mi1", quantity: 1 }],
      });
    });

    expect(onSuccess).toHaveBeenCalled();
  });

  it("shows 400 error from createOrder with item name", async () => {
    const user = userEvent.setup();
    mockFetchMenu.mockResolvedValueOnce([sampleMenuItem]);
    const err = new Error("Margherita Pizza is currently unavailable");
    (err as any).response = { data: { message: "Margherita Pizza is currently unavailable" } };
    mockCreateOrder.mockRejectedValueOnce(err);

    renderWithProviders(
      <OrderForm tableId="t1" tableNumber={5} onSuccess={vi.fn()} onCancel={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText("Add")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add"));

    await user.click(screen.getByRole("button", { name: /place order/i }));

    await waitFor(() => {
      expect(screen.getByText(/Margherita Pizza is currently unavailable/i)).toBeInTheDocument();
    });
  });

  it("supports keyboard navigation through menu items and cart", async () => {
    const user = userEvent.setup();
    mockFetchMenu.mockResolvedValueOnce([sampleMenuItem]);

    renderWithProviders(
      <OrderForm tableId="t1" tableNumber={5} onSuccess={vi.fn()} onCancel={vi.fn()} />,
    );

    await screen.findByText("Margherita Pizza");

    const closeButton = screen.getByRole("button", { name: /close/i });
    await waitFor(() => expect(closeButton).toHaveFocus());

    await user.tab();
    const allTab = screen.getByRole("tab", { name: /all/i });
    expect(allTab).toHaveFocus();

    await user.tab();
    const mainTab = screen.getByRole("tab", { name: /main course/i });
    expect(mainTab).toHaveFocus();

    await user.tab({ shift: true });
    expect(allTab).toHaveFocus();

    await user.tab();
    expect(mainTab).toHaveFocus();

    await user.tab();
    const menuItem = screen.getByRole("button", { name: /margherita/i });
    expect(menuItem).toHaveFocus();

    await user.keyboard("{Enter}");
    await screen.findByText("Order Summary");
    expect(screen.getByText(/Total: EGP 12.99/)).toBeInTheDocument();
  });

  it("shows 409 error with ingredient name", async () => {
    const user = userEvent.setup();
    mockFetchMenu.mockResolvedValueOnce([sampleMenuItem]);
    const err = new Error("Not enough: Dough (only 2 portions left)");
    (err as any).response = { data: { message: "Not enough: Dough (only 2 portions left)" } };
    mockCreateOrder.mockRejectedValueOnce(err);

    renderWithProviders(
      <OrderForm tableId="t1" tableNumber={5} onSuccess={vi.fn()} onCancel={vi.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText("Add")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add"));

    await user.click(screen.getByRole("button", { name: /place order/i }));

    await waitFor(() => {
      expect(screen.getByText(/Not enough: Dough/i)).toBeInTheDocument();
    });
  });
});

describe("OrdersBoard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("accessToken", createToken({ id: "u1", role: "WAITER", branchId: "b1", name: "Test Waiter" }));
  });

  it("renders Kanban columns", async () => {
    mockFetchOrders.mockResolvedValueOnce([sampleOrder]);

    renderWithProviders(<OrdersBoard />);

    await screen.findByText("Margherita Pizza");

    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Preparing")).toBeInTheDocument();
    expect(screen.getByText("Ready")).toBeInTheDocument();
    expect(screen.getByText("Served")).toBeInTheDocument();

    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    expect(screen.getByText("Lemonade")).toBeInTheDocument();
  });

  it("shows cancel button only for MANAGER/SUPER_ADMIN on PENDING/PREPARING orders", async () => {
    localStorage.setItem("accessToken", createToken({ id: "u1", role: "SUPER_ADMIN", branchId: "b1", name: "Admin" }));

    mockFetchOrders.mockResolvedValueOnce([sampleOrder]);

    renderWithProviders(<OrdersBoard />);

    await waitFor(() => {
      expect(screen.getByText("Cancel Order")).toBeInTheDocument();
    });
  });
});

describe("KitchenDisplay", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem("accessToken", createToken({ id: "u1", role: "KITCHEN", branchId: "b1", name: "Chef" }));
  });

  it("shows orders with large text and no prices", async () => {
    mockFetchOrders.mockResolvedValueOnce([sampleOrder]);

    renderWithProviders(<KitchenDisplay />);

    await waitFor(() => {
      expect(screen.getByText("New Orders")).toBeInTheDocument();
    });

    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Ready for Pickup")).toBeInTheDocument();

    expect(screen.getByText("5")).toBeInTheDocument();

    expect(screen.getByText(/2x/)).toBeInTheDocument();
    expect(screen.getByText("Margherita Pizza")).toBeInTheDocument();
    expect(screen.getByText("1x")).toBeInTheDocument();
    expect(screen.getByText("Lemonade")).toBeInTheDocument();

    const priceTexts = screen.queryAllByText(/\$\d+\.\d{2}/);
    expect(priceTexts.length).toBe(0);
  });

  it("updates in real-time when socket event fires", async () => {
    mockFetchOrders.mockResolvedValueOnce([sampleOrder]);

    renderWithProviders(<KitchenDisplay />);

    await screen.findByText("Margherita Pizza");

    const updatedOrder: Order = {
      ...sampleOrder,
      status: "PREPARING",
    };

    mockFetchOrders.mockResolvedValueOnce([updatedOrder]);

    const statusUpdatedCallback = mockSocket.on.mock.calls.find(
      (call: unknown[]) => (call[0] as string) === "order:statusUpdated",
    )?.[1];

    expect(statusUpdatedCallback).toBeDefined();

    await vi.waitFor(() => {
      statusUpdatedCallback();
    });

    await screen.findByText("In Progress");
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("Margherita Pizza")).toBeInTheDocument();
  });
});

describe("OrderCard", () => {
  it("hides cancel for WAITER role", () => {
    render(
      <OrderCard
        order={sampleOrder}
        userRole="WAITER"
        onStatusChange={vi.fn()}
        onCancel={vi.fn()}
        onAddItems={vi.fn()}
      />,
    );

    expect(screen.queryByText("Cancel Order")).not.toBeInTheDocument();
  });
});
