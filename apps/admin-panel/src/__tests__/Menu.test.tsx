import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Menu } from "../pages/Menu";
import { AuthProvider } from "../hooks/useAuth";

vi.mock("../services/apiClient", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn(), interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } } }));

const mockFetchMenu = vi.fn();
const mockFetchInventory = vi.fn();
const mockUpdateMenuItem = vi.fn();
const mockDeleteMenuItem = vi.fn();

vi.mock("../services/menuService", () => ({
  fetchMenu: (...args: unknown[]) => mockFetchMenu(...args),
  createMenuItem: vi.fn(),
  updateMenuItem: (...args: unknown[]) => mockUpdateMenuItem(...args),
  deleteMenuItem: (...args: unknown[]) => mockDeleteMenuItem(...args),
}));

vi.mock("../services/inventoryService", () => ({
  fetchInventory: (...args: unknown[]) => mockFetchInventory(...args),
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

function renderMenu() {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <Menu />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

const mockMenuItems = [
  {
    id: "menu-1",
    branchId: "br-1",
    name: "Caesar Salad",
    description: "Fresh romaine lettuce",
    price: 12.99,
    category: "Appetizer",
    isAvailable: true,
    imageUrl: null,
    ingredients: [
      {
        id: "ing-1",
        inventoryItemId: "inv-1",
        quantityUsed: 0.5,
        inventoryItem: { id: "inv-1", itemName: "Lettuce", unit: "kg" },
      },
    ],
    createdAt: "2024-01-01",
  },
  {
    id: "menu-2",
    branchId: "br-1",
    name: "Grilled Chicken",
    description: "Herb-marinated chicken breast",
    price: 24.99,
    category: "Main Course",
    isAvailable: false,
    imageUrl: null,
    ingredients: [
      {
        id: "ing-2",
        inventoryItemId: "inv-2",
        quantityUsed: 0.3,
        inventoryItem: { id: "inv-2", itemName: "Chicken", unit: "kg" },
      },
    ],
    createdAt: "2024-01-01",
  },
];

const mockInventoryItems = [
  { id: "inv-1", branchId: "br-1", itemName: "Lettuce", unit: "kg", quantityInStock: 10, reorderThreshold: 5, supplier: null, lastRestockedAt: null },
  { id: "inv-2", branchId: "br-1", itemName: "Chicken", unit: "kg", quantityInStock: 20, reorderThreshold: 5, supplier: null, lastRestockedAt: null },
];

describe("Menu Page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchMenu.mockResolvedValue(mockMenuItems);
    mockFetchInventory.mockResolvedValue(mockInventoryItems);
  });

  it("renders menu items in table", async () => {
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });
    expect(screen.getByText("Grilled Chicken")).toBeInTheDocument();
  });

  it("shows category filter tabs", async () => {
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("All")).toBeInTheDocument();
    });
    const appetizersButtons = screen.getAllByText("Appetizer");
    expect(appetizersButtons.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Dessert")).toBeInTheDocument();
  });

  it("filters items by category", async () => {
    const user = userEvent.setup();
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });

    const appetizersButtons = screen.getAllByText("Appetizer");
    const tabButton = appetizersButtons.find(
      (el) => el.tagName === "BUTTON"
    );
    await user.click(tabButton!);

    expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    expect(screen.queryByText("Grilled Chicken")).not.toBeInTheDocument();
  });

  it("toggles availability via Hide button", async () => {
    const user = userEvent.setup();
    mockUpdateMenuItem.mockResolvedValue({});
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });

    const hideButtons = screen.getAllByText("Hide");
    await user.click(hideButtons[0]!);

    await waitFor(() => {
      expect(mockUpdateMenuItem).toHaveBeenCalledWith("menu-1", { isAvailable: false });
    });
  });

  it("shows No in badge for unavailable items", async () => {
    renderMenu();

    await waitFor(() => {
      const badges = screen.getAllByText("No");
      expect(badges.length).toBeGreaterThan(0);
    });
  });

  it("opens Add Menu Item modal", async () => {
    const user = userEvent.setup();
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add Menu Item"));
    expect(screen.getByText("Add Menu Item", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Price")).toBeInTheDocument();
  });

  it("disables save button when form is invalid", async () => {
    const user = userEvent.setup();
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add Menu Item"));

    const saveBtn = screen.getByRole("button", { name: /save/i });
    expect(saveBtn).toBeDisabled();
  });

  it("traps focus inside modal when open", async () => {
    const user = userEvent.setup();
    renderMenu();

    await waitFor(() => {
      expect(screen.getByText("Caesar Salad")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Add Menu Item"));

    const closeButton = screen.getByRole("button", { name: /close/i });
    const nameInput = screen.getByLabelText("Name");

    await waitFor(() => expect(closeButton).toHaveFocus());

    await user.tab();
    expect(nameInput).toHaveFocus();

    await user.tab({ shift: true });
    expect(closeButton).toHaveFocus();
  });
});
