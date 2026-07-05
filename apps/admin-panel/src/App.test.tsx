import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "./hooks/useAuth";
import { Login } from "./pages/Login";
import { Unauthorized } from "./pages/Unauthorized";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { RoleGate } from "./routes/RoleGate";
import { Sidebar } from "./components/Layout/Sidebar";
import { Header } from "./components/Layout/Header";

vi.mock("./services/apiClient", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn().mockResolvedValue({ data: { data: [] } }),
  },
}));

import apiClient from "./services/apiClient";
const mockPost = vi.mocked(apiClient.post);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function renderWithAuth(ui: React.ReactNode, { route = "/" } = {}) {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/dashboard" element={<div>Dashboard Page</div>} />
            <Route path="/tables" element={<div>Tables Page</div>} />
            <Route path="/kitchen" element={<div>Kitchen Page</div>} />
            <Route path="/inventory" element={<div>Inventory Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={ui} />
            </Route>
            <Route
              path="/role-gated"
              element={
                <RoleGate allowedRoles={["SUPER_ADMIN", "BRANCH_MANAGER"]}>
                  <div>Admin Only Content</div>
                </RoleGate>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function createToken(payload: Record<string, unknown>) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.sig`;
}

describe("Login Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders the login form", () => {
    renderWithAuth(<Login />, { route: "/login" });
    expect(screen.getByText("Restaurant Admin")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("shows validation errors for invalid input", async () => {
    const user = userEvent.setup();
    renderWithAuth(<Login />, { route: "/login" });

    await user.type(screen.getByLabelText("Email"), "bad");
    await user.type(screen.getByLabelText("Password"), "12");

    expect(await screen.findByText("Invalid email address")).toBeInTheDocument();
  });

  it("shows generic error for invalid credentials", async () => {
    const user = userEvent.setup();
    mockPost.mockRejectedValueOnce(new Error("Unauthorized"));

    renderWithAuth(<Login />, { route: "/login" });

    await user.type(screen.getByLabelText("Email"), "test@example.com");
    await user.type(screen.getByLabelText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid email or password")).toBeInTheDocument();
    });
  });

  it("redirects to dashboard if already logged in", () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    renderWithAuth(<Login />, { route: "/login" });
    expect(screen.getByText("Dashboard Page")).toBeInTheDocument();
  });
});

describe("Protected Route", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("redirects to /login when not authenticated", () => {
    renderWithAuth(<div>Protected</div>, { route: "/protected" });
    expect(screen.getByText("Restaurant Admin")).toBeInTheDocument();
  });

  it("renders content when authenticated", () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    renderWithAuth(<div>Protected Content</div>, { route: "/protected" });
    expect(screen.getByText("Protected Content")).toBeInTheDocument();
  });
});

describe("Role Gate", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("redirects to /unauthorized when role not allowed", () => {
    const token = createToken({
      id: "1",
      role: "WAITER",
      name: "Waiter User",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    renderWithAuth(<div>Protected</div>, { route: "/role-gated" });
    expect(screen.getByText("403")).toBeInTheDocument();
  });

  it("renders content when role is allowed", () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "Admin",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    renderWithAuth(<div>Protected</div>, { route: "/role-gated" });
    expect(screen.getByText("Admin Only Content")).toBeInTheDocument();
  });
});

describe("Sidebar", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  function renderSidebar(role: string) {
    const token = createToken({
      id: "1",
      role,
      name: "Test User",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    return render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <Sidebar />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );
  }

  it("shows all nav items for SUPER_ADMIN", () => {
    renderSidebar("SUPER_ADMIN");
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("Kitchen")).toBeInTheDocument();
    expect(screen.getByText("Tables")).toBeInTheDocument();
    expect(screen.getByText("Menu")).toBeInTheDocument();
    expect(screen.getByText("Inventory")).toBeInTheDocument();
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.getByText("Branches")).toBeInTheDocument();
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("Reservations")).toBeInTheDocument();
  });

  it("hides Branches for BRANCH_MANAGER", () => {
    renderSidebar("BRANCH_MANAGER");
    expect(screen.queryByText("Branches")).not.toBeInTheDocument();
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Menu")).toBeInTheDocument();
  });

  it("shows only Orders, Tables, Reservations for WAITER", () => {
    renderSidebar("WAITER");
    expect(screen.getByText("Orders")).toBeInTheDocument();
    expect(screen.getByText("Tables")).toBeInTheDocument();
    expect(screen.getByText("Reservations")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Kitchen")).not.toBeInTheDocument();
    expect(screen.queryByText("Menu")).not.toBeInTheDocument();
    expect(screen.queryByText("Inventory")).not.toBeInTheDocument();
    expect(screen.queryByText("Reports")).not.toBeInTheDocument();
    expect(screen.queryByText("Branches")).not.toBeInTheDocument();
    expect(screen.queryByText("Users")).not.toBeInTheDocument();
  });

  it("shows only Kitchen for KITCHEN", () => {
    renderSidebar("KITCHEN");
    expect(screen.getByText("Kitchen")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Orders")).not.toBeInTheDocument();
    expect(screen.queryByText("Tables")).not.toBeInTheDocument();
    expect(screen.queryByText("Menu")).not.toBeInTheDocument();
    expect(screen.queryByText("Inventory")).not.toBeInTheDocument();
  });
});

describe("Header", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("displays user name and logout button", () => {
    const token = createToken({
      id: "1",
      role: "SUPER_ADMIN",
      name: "John Doe",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <Header />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Logout")).toBeInTheDocument();
  });
});
