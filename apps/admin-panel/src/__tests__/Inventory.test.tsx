import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Inventory } from "../pages/Inventory";
import { AuthProvider } from "../hooks/useAuth";

vi.mock("../services/apiClient", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } } }));

const mockFetchInventory = vi.fn();
const mockCreateInventoryItem = vi.fn();
const mockUpdateInventoryItem = vi.fn();

vi.mock("../services/inventoryService", () => ({
  fetchInventory: (...args: unknown[]) => mockFetchInventory(...args),
  createInventoryItem: (...args: unknown[]) => mockCreateInventoryItem(...args),
  updateInventoryItem: (...args: unknown[]) => mockUpdateInventoryItem(...args),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function createToken(payload: Record<string, unknown>) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

beforeEach(() => {
  const token = createToken({ id: "1", role: "SUPER_ADMIN", name: "Admin", exp: Date.now() / 1000 + 3600 });
  localStorage.setItem("accessToken", token);
});

function renderInventory() {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <Inventory />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const mockItems = [
  {
    id: "inv-1",
    branchId: "br-1",
    itemName: "Tomatoes",
    unit: "kg",
    quantityInStock: 50,
    reorderThreshold: 20,
    supplier: "Fresh Farms",
    lastRestockedAt: null,
  },
  {
    id: "inv-2",
    branchId: "br-1",
    itemName: "Olive Oil",
    unit: "liters",
    quantityInStock: 3,
    reorderThreshold: 5,
    supplier: "Italian Imports",
    lastRestockedAt: null,
  },
  {
    id: "inv-3",
    branchId: "br-1",
    itemName: "Salt",
    unit: "kg",
    quantityInStock: 6,
    reorderThreshold: 5,
    supplier: null,
    lastRestockedAt: null,
  },
];

describe("Inventory Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchInventory.mockResolvedValue(mockItems);
  });

  it("renders inventory table with all items", async () => {
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Tomatoes")).toBeInTheDocument();
    });
    expect(screen.getByText("Olive Oil")).toBeInTheDocument();
    expect(screen.getByText("Salt")).toBeInTheDocument();
  });

  it("shows Low Stock badge for items below threshold", async () => {
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Low Stock")).toBeInTheDocument();
    });
  });

  it("shows Approaching badge for items near threshold", async () => {
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Approaching")).toBeInTheDocument();
    });
  });

  it("shows In Stock badge for items above threshold", async () => {
    renderInventory();

    await waitFor(() => {
      const badges = screen.getAllByText("In Stock");
      expect(badges.length).toBeGreaterThan(0);
    });
  });

  it("opens create modal when Add Item is clicked", async () => {
    const user = userEvent.setup();
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Tomatoes")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add Item"));
    expect(screen.getByText("Add Inventory Item")).toBeInTheDocument();
    expect(screen.getByLabelText("Item Name")).toBeInTheDocument();
  });

  it("disables save button when form is invalid", async () => {
    const user = userEvent.setup();
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Tomatoes")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add Item"));

    const saveBtn = screen.getByRole("button", { name: /save/i });
    expect(saveBtn).toBeDisabled();
  });

  it("opens restock modal when Restock is clicked", async () => {
    const user = userEvent.setup();
    renderInventory();

    await waitFor(() => {
      expect(screen.getByText("Tomatoes")).toBeInTheDocument();
    });

    const restockButtons = screen.getAllByText("Restock");
    await user.click(restockButtons[0]!);

    expect(screen.getByText(/Restock: Tomatoes/)).toBeInTheDocument();
    expect(screen.getByLabelText("Quantity to Add")).toBeInTheDocument();
  });
});
