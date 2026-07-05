import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Branches } from "./Branches";
import type { Branch } from "../services/branchService";

const mockFetchBranches = vi.fn();
const mockCreateBranch = vi.fn();
const mockUpdateBranch = vi.fn();
const mockToggleBranchActive = vi.fn();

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

vi.mock("../services/branchService", () => ({
  get fetchBranches() { return mockFetchBranches; },
  get createBranch() { return mockCreateBranch; },
  get updateBranch() { return mockUpdateBranch; },
  get toggleBranchActive() { return mockToggleBranchActive; },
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

describe("Branches Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);
  });

  it("renders branches table with data", async () => {
    const branches: Branch[] = [
      { id: "b1", name: "Downtown Branch", address: "123 Main St", phone: "555-0100", isActive: true, createdAt: "2024-01-01" },
      { id: "b2", name: "Uptown Branch", address: "456 Oak Ave", phone: "555-0200", isActive: false, createdAt: "2024-01-02" },
    ];
    mockFetchBranches.mockResolvedValueOnce(branches);

    renderWithProviders(<Branches />);

    await waitFor(() => {
      expect(screen.getByText("Downtown Branch")).toBeInTheDocument();
      expect(screen.getByText("Uptown Branch")).toBeInTheDocument();
      expect(screen.getByText("Active")).toBeInTheDocument();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
    });
  });

  it("opens create branch modal and shows form fields", async () => {
    const user = userEvent.setup();
    mockFetchBranches.mockResolvedValueOnce([]);

    renderWithProviders(<Branches />);

    await waitFor(() => {
      expect(screen.getByText("No branches found")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /add branch/i }));

    expect(screen.getByRole("heading", { name: "Create Branch" })).toBeInTheDocument();
    expect(screen.getByLabelText("Branch Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Address")).toBeInTheDocument();
    expect(screen.getByLabelText("Phone")).toBeInTheDocument();
  });

  it("shows validation errors for invalid input", async () => {
    const user = userEvent.setup();
    mockFetchBranches.mockResolvedValueOnce([]);

    renderWithProviders(<Branches />);

    await waitFor(() => {
      expect(screen.getByText("No branches found")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /add branch/i }));
    await user.click(screen.getByRole("button", { name: /create branch/i }));

    await waitFor(() => {
      expect(screen.getByText("Name must be at least 2 characters")).toBeInTheDocument();
    });
  });

  it("submits create branch form with valid data", async () => {
    const user = userEvent.setup();
    mockFetchBranches.mockResolvedValueOnce([]);
    mockCreateBranch.mockResolvedValueOnce({
      id: "b3", name: "New Branch", address: "789 Elm St", phone: "555-0300", isActive: true, createdAt: "2024-01-03",
    });

    renderWithProviders(<Branches />);

    await waitFor(() => {
      expect(screen.getByText("No branches found")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /add branch/i }));

    await user.type(screen.getByLabelText("Branch Name"), "New Branch");
    await user.type(screen.getByLabelText("Address"), "789 Elm St");
    await user.type(screen.getByLabelText("Phone"), "555-0300");

    const submitBtn = screen.getByRole("button", { name: /create branch/i });
    await user.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateBranch).toHaveBeenCalledTimes(1);
    });
  });
});
