import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../hooks/useAuth";
import { Reservations } from "./Reservations";
import type { Reservation } from "shared-types";

const mockFetchReservations = vi.fn();
const mockCreateReservation = vi.fn();
const mockCancelReservation = vi.fn();
const mockFetchTables = vi.fn();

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

vi.mock("../services/reservationService", () => ({
  get fetchReservations() { return mockFetchReservations; },
  get createReservation() { return mockCreateReservation; },
  get cancelReservation() { return mockCancelReservation; },
}));

vi.mock("../services/tableService", () => ({
  get fetchTables() { return mockFetchTables; },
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

const sampleReservations: Reservation[] = [
  {
    id: "r1",
    branchId: "b1",
    tableId: "11111111-1111-4111-1111-111111111111",
    customerName: "Ahmed",
    phoneNumber: "01012345678",
    numberOfGuests: 4,
    reservationDate: new Date(Date.now() + 86400000).toISOString(),
    status: "CONFIRMED",
    createdAt: new Date().toISOString(),
    table: { tableNumber: 3, capacity: 4 },
  },
  {
    id: "r2",
    branchId: "b1",
    tableId: "22222222-2222-4222-2222-222222222222",
    customerName: "Sara",
    phoneNumber: "01098765432",
    numberOfGuests: 2,
    reservationDate: new Date(Date.now() + 172800000).toISOString(),
    status: "CANCELLED",
    createdAt: new Date().toISOString(),
    table: { tableNumber: 5, capacity: 2 },
  },
];

const sampleTables = [
  { id: "11111111-1111-4111-1111-111111111111", branchId: "b1", tableNumber: 3, capacity: 4, status: "AVAILABLE", qrCodeUrl: null, qrToken: "tok1" },
  { id: "22222222-2222-4222-2222-222222222222", branchId: "b1", tableNumber: 5, capacity: 2, status: "AVAILABLE", qrCodeUrl: null, qrToken: "tok2" },
];

describe("Reservations Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();

    const token = createToken({
      id: "u1",
      role: "WAITER",
      branchId: "b1",
      name: "Test Waiter",
      exp: Date.now() / 1000 + 3600,
    });
    localStorage.setItem("accessToken", token);

    mockFetchReservations.mockResolvedValue(sampleReservations);
    mockFetchTables.mockResolvedValue(sampleTables);
  });

  it("renders reservation table with data", async () => {
    renderWithProviders(<Reservations />);

    await waitFor(() => {
      expect(screen.getByText("Ahmed")).toBeInTheDocument();
      expect(screen.getByText("Sara")).toBeInTheDocument();
    });
    expect(screen.getByText("Table 3")).toBeInTheDocument();
    expect(screen.getByText("Table 5")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();
  });

  it("validates phone format client-side in create form", async () => {
    const user = userEvent.setup();
    mockFetchReservations.mockResolvedValue([]);
    mockFetchTables.mockResolvedValue(sampleTables);

    renderWithProviders(<Reservations />);

    await waitFor(() => {
      expect(screen.getByText("Create Reservation")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Create Reservation"));

    await screen.findByRole("dialog");

    await user.type(screen.getByLabelText("Customer Name"), "Ali");
    await user.type(screen.getByLabelText("Phone Number"), "123");
    await user.type(screen.getByLabelText("Number of Guests"), "2");
    await user.selectOptions(screen.getByLabelText("Table"), "11111111-1111-4111-1111-111111111111");
    await user.type(screen.getByLabelText("Date & Time"), "2099-12-31T20:00");

    const modal = screen.getByRole("dialog");
    await user.click(within(modal).getByRole("button", { name: /create reservation/i }));

    await waitFor(() => {
      expect(screen.getByText(/Invalid Egyptian mobile/i)).toBeInTheDocument();
    });
  });

  it("shows 409 conflict inline error", async () => {
    const user = userEvent.setup();
    mockFetchReservations.mockResolvedValue([]);
    mockFetchTables.mockResolvedValue(sampleTables);
    mockCreateReservation.mockRejectedValueOnce(new Error("Table #3 is already reserved at this time"));

    renderWithProviders(<Reservations />);

    await waitFor(() => {
      expect(screen.getByText("Create Reservation")).toBeInTheDocument();
    });

    await user.click(screen.getByText("Create Reservation"));

    await screen.findByRole("dialog");

    await user.type(screen.getByLabelText("Customer Name"), "Ali");
    await user.type(screen.getByLabelText("Phone Number"), "01012345678");
    await user.type(screen.getByLabelText("Number of Guests"), "2");
    await user.selectOptions(screen.getByLabelText("Table"), "11111111-1111-4111-1111-111111111111");
    await user.type(screen.getByLabelText("Date & Time"), "2099-12-31T20:00");

    const modal = screen.getByRole("dialog");
    await user.click(within(modal).getByRole("button", { name: /create reservation/i }));

    await waitFor(() => {
      expect(screen.getByText(/already reserved/i)).toBeInTheDocument();
    });
  });

  it("shows cancel confirmation then succeeds", async () => {
    const user = userEvent.setup();
    mockCancelReservation.mockResolvedValueOnce({ ...sampleReservations[0], status: "CANCELLED" });

    renderWithProviders(<Reservations />);

    await waitFor(() => {
      expect(screen.getByText("Ahmed")).toBeInTheDocument();
    });

    const cancelButtons = screen.getAllByText("Cancel");
    await user.click(cancelButtons[0]!);

    await screen.findByText(/Are you sure/i);

    await user.click(screen.getByRole("button", { name: /cancel reservation$/i }));

    await waitFor(() => {
      expect(mockCancelReservation).toHaveBeenCalledWith("r1", expect.anything());
    });
  });

  it("filters reservations by date", async () => {
    const user = userEvent.setup();
    mockFetchReservations.mockResolvedValue([]);

    renderWithProviders(<Reservations />);

    await waitFor(() => {
      expect(screen.getByText(/No reservations for this date/i)).toBeInTheDocument();
    });

    expect(mockFetchReservations).toHaveBeenCalledWith(expect.any(String));

    const datePicker = screen.getByLabelText(/Filter by date/i);
    await user.clear(datePicker);
    await user.type(datePicker, "2099-06-15");

    await waitFor(() => {
      expect(mockFetchReservations).toHaveBeenCalledWith("2099-06-15");
    });
  });
});
