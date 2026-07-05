import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Users } from "./Users";

vi.mock("../services/apiClient", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

vi.mock("../services/userService", () => ({
  fetchUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deactivateUser: vi.fn(),
}));

import apiClient from "../services/apiClient";
import { fetchUsers } from "../services/userService";

const mockGet = vi.mocked(apiClient.get);
const mockFetchUsers = vi.mocked(fetchUsers);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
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

describe("Users Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    mockGet.mockImplementation(async (url: string) => {
      if (url === "/auth/refresh") {
        return { data: { data: { accessToken: "new-token" } } };
      }
      return { data: { data: [] } };
    });
  });

  it("renders users table with data", async () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      branchId: "b1",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchUsers.mockResolvedValueOnce([
      {
        id: "u1",
        name: "John Waiter",
        email: "john@example.com",
        role: "WAITER",
        branchId: "b1",
        createdAt: "2024-01-01",
      },
      {
        id: "u2",
        name: "Jane Manager",
        email: "jane@example.com",
        role: "BRANCH_MANAGER",
        branchId: "b1",
        createdAt: "2024-01-02",
      },
    ]);

    renderWithProviders(<Users />);

    await waitFor(() => {
      expect(screen.getByText("John Waiter")).toBeInTheDocument();
      expect(screen.getByText("Jane Manager")).toBeInTheDocument();
      expect(screen.getByText("john@example.com")).toBeInTheDocument();
      expect(screen.getByText("Waiter")).toBeInTheDocument();
      expect(screen.getByText("Branch Manager")).toBeInTheDocument();
    });
  });

  it("BRANCH_MANAGER cannot see Add User button (only SUPER_ADMIN can)", async () => {
    const token = createToken({
      id: "1",
      role: "BRANCH_MANAGER",
      name: "Manager",
      branchId: "b1",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchUsers.mockResolvedValueOnce([]);

    renderWithProviders(<Users />);

    await waitFor(() => {
      expect(screen.getByText("No users found")).toBeInTheDocument();
    });

    expect(screen.queryByText("Add User")).not.toBeInTheDocument();
  });

  it("SUPER_ADMIN can see all role options in dropdown", async () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      branchId: "b1",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchUsers.mockResolvedValueOnce([]);

    renderWithProviders(<Users />);

    await waitFor(() => {
      expect(screen.getByText("No users found")).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await user.click(screen.getByText("Add User"));

    const roleSelect = screen.getByLabelText("Role");
    const options = roleSelect.querySelectorAll("option");
    const optionTexts = Array.from(options).map((o) => o.textContent);

    expect(optionTexts).toContain("Waiter");
    expect(optionTexts).toContain("Kitchen");
    expect(optionTexts).toContain("Branch Manager");
  });

  it("does not show deactivate button for current user", async () => {
    const token = createToken({
      id: "u1",
      role: "SUPER_ADMIN",
      name: "Admin",
      branchId: "b1",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchUsers.mockResolvedValueOnce([
      {
        id: "u1",
        name: "Admin User",
        email: "admin@example.com",
        role: "SUPER_ADMIN",
        branchId: "b1",
        createdAt: "2024-01-01",
      },
    ]);

    renderWithProviders(<Users />);

    await waitFor(() => {
      expect(screen.getByText("Admin User")).toBeInTheDocument();
    });

    expect(screen.queryByText("Deactivate")).not.toBeInTheDocument();
  });
});
