import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Tables } from "./Tables";
import type { Table } from "../services/tableService";

const mockFetchTables = vi.fn();
const mockCreateTable = vi.fn();
const mockUpdateTable = vi.fn();
const mockUpdateTableStatus = vi.fn();
const mockFetchQRCodeBlob = vi.fn();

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

vi.mock("../services/tableService", () => ({
  get fetchTables() { return mockFetchTables; },
  get createTable() { return mockCreateTable; },
  get updateTable() { return mockUpdateTable; },
  get updateTableStatus() { return mockUpdateTableStatus; },
  get fetchQRCodeBlob() { return mockFetchQRCodeBlob; },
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

const sampleTables: Table[] = [
  { id: "t1", branchId: "b1", tableNumber: 1, capacity: 4, status: "AVAILABLE", qrCodeUrl: null, qrToken: "qr1" },
  { id: "t2", branchId: "b1", tableNumber: 2, capacity: 6, status: "OCCUPIED", qrCodeUrl: null, qrToken: "qr2" },
  { id: "t3", branchId: "b1", tableNumber: 3, capacity: 2, status: "RESERVED", qrCodeUrl: null, qrToken: "qr3" },
];

describe("Tables Page", () => {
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
    mockFetchQRCodeBlob.mockResolvedValue(new Blob());
  });

  it("renders table cards with correct status colors", async () => {
    mockFetchTables.mockResolvedValueOnce(sampleTables);

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("3")).toBeInTheDocument();
      expect(screen.getAllByText("Available").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Occupied").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Reserved").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("opens action panel when a table card is clicked", async () => {
    const user = userEvent.setup();
    mockFetchTables.mockResolvedValueOnce(sampleTables);

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText("2")).toBeInTheDocument();
    });

    await user.click(screen.getByText("2").closest("button")!);

    expect(screen.getByText(/table 2/i)).toBeInTheDocument();
    expect(screen.getByText("6 seats")).toBeInTheDocument();
    expect(screen.getByText("Print QR")).toBeInTheDocument();
  });

  it("opens add table modal with form fields", async () => {
    const user = userEvent.setup();
    mockFetchTables.mockResolvedValueOnce([]);

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText(/no tables/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /add table/i }));

    expect(screen.getByRole("heading", { name: /add table/i })).toBeInTheDocument();
    expect(screen.getByLabelText("Table Number")).toBeInTheDocument();
    expect(screen.getByLabelText("Capacity")).toBeInTheDocument();
  });

  it("submits create table form with valid data", async () => {
    const user = userEvent.setup();
    mockFetchTables.mockResolvedValueOnce([]);
    mockCreateTable.mockResolvedValueOnce({ id: "t4", branchId: "b1", tableNumber: 1, capacity: 4, status: "AVAILABLE", qrCodeUrl: null, qrToken: "qr4" });

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText(/no tables/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /add table/i }));

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    const form = screen.getByRole("dialog").querySelector("form")!;
    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockCreateTable).toHaveBeenCalled();
    });
  });

  it("opens print QR in new window when Print QR is clicked", async () => {
    const user = userEvent.setup();
    const mockWrite = vi.fn();
    const mockClose = vi.fn();
    const mockOpen = vi.fn().mockReturnValue({ document: { write: mockWrite, close: mockClose } });
    vi.stubGlobal("open", mockOpen);
    vi.stubGlobal("FileReader", class {
      onload: (() => void) | null = null;
      readAsDataURL() {
        this.onload?.();
      }
      result = "data:image/png;base64,test";
    });
    mockFetchTables.mockResolvedValueOnce(sampleTables);

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
    });

    await user.click(screen.getByText("1").closest("button")!);
    await user.click(screen.getByText("Print QR"));

    await waitFor(() => {
      expect(mockOpen).toHaveBeenCalledWith("", "_blank");
    });
    expect(mockWrite).toHaveBeenCalled();
    expect(mockClose).toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it("shows error message when status update fails", async () => {
    const user = userEvent.setup();
    mockFetchTables.mockResolvedValueOnce(sampleTables);
    mockUpdateTableStatus.mockRejectedValueOnce({
      response: { data: { message: "Cannot set table to AVAILABLE; there are active orders" } },
    });

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getByText("1")).toBeInTheDocument();
    });

    await user.click(screen.getByText("1").closest("button")!);

    await user.click(screen.getByText(/set occupied/i));

    await waitFor(() => {
      expect(screen.getByText(/cannot set table to available/i)).toBeInTheDocument();
    });
  });

  it("renders legend with all three status colors", async () => {
    mockFetchTables.mockResolvedValueOnce(sampleTables);

    renderWithProviders(<Tables />);

    await waitFor(() => {
      expect(screen.getAllByText("Available").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Occupied").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText("Reserved").length).toBeGreaterThanOrEqual(1);
    });
  });
});
