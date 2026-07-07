import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { MenuView } from "./pages/MenuView";
import { NotFound } from "./pages/NotFound";
import { MenuItemCard } from "./components/MenuItemCard";
import { CategoryTabs } from "./components/CategoryTabs";

const mockPublicMenuResponse = {
  branchName: "Test Branch",
  tableName: "5",
  categories: ["Pizza", "Drinks"],
  items: [
    {
      id: "1",
      name: "Margherita",
      description: "Classic tomato & mozzarella",
      price: 12.99,
      category: "Pizza",
      imageUrl: "/pizza.jpg",
      isAvailable: true,
    },
    {
      id: "2",
      name: "Pepperoni",
      description: null,
      price: 14.99,
      category: "Pizza",
      imageUrl: null,
      isAvailable: true,
    },
    {
      id: "3",
      name: "Cola",
      description: "Canned soda",
      price: 2.5,
      category: "Drinks",
      imageUrl: "/cola.jpg",
      isAvailable: false,
    },
  ],
};

const mockFetchPublicMenu = vi.fn();

vi.mock("./services/publicMenuClient", () => ({
  get fetchPublicMenu() {
    return mockFetchPublicMenu;
  },
}));

function renderMenuView() {
  return render(
    <MemoryRouter initialEntries={["/menu/test-token"]}>
      <Routes>
        <Route path="/menu/:qrToken" element={<MenuView />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MenuView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders items grouped by category", async () => {
    mockFetchPublicMenu.mockResolvedValueOnce(mockPublicMenuResponse);
    renderMenuView();

    await waitFor(() => {
      expect(screen.getByText("Test Branch")).toBeInTheDocument();
    });

    expect(screen.getByText("Table 5")).toBeInTheDocument();
    expect(screen.getByText("Margherita")).toBeInTheDocument();
    expect(screen.getByText("Pepperoni")).toBeInTheDocument();
    expect(screen.getByText("Classic tomato & mozzarella")).toBeInTheDocument();
    expect(screen.getByText("EGP 12.99")).toBeInTheDocument();
  });

  it("shows NotFound for invalid qrToken", async () => {
    mockFetchPublicMenu.mockRejectedValueOnce(new Error("NOT_FOUND"));
    renderMenuView();

    await waitFor(() => {
      expect(
        screen.getByText(
          "This table does not exist, or the link is invalid. Please ask a staff member for assistance.",
        ),
      ).toBeInTheDocument();
    });
  });

  it("shows loading skeleton while fetching", () => {
    mockFetchPublicMenu.mockReturnValueOnce(new Promise(() => {}));
    renderMenuView();

    expect(screen.queryByText("Test Branch")).not.toBeInTheDocument();
    const skeleton = document.querySelector(".animate-pulse");
    expect(skeleton).toBeInTheDocument();
  });

  it("filters items when a category tab is clicked", async () => {
    mockFetchPublicMenu.mockResolvedValueOnce(mockPublicMenuResponse);
    const user = userEvent.setup();
    renderMenuView();

    await screen.findByText("Test Branch");

    expect(screen.getByText("Margherita")).toBeInTheDocument();
    expect(screen.getByText("Cola")).toBeInTheDocument();

    await user.click(screen.getByText("Pizza"));

    expect(screen.getByText("Margherita")).toBeInTheDocument();
    expect(screen.queryByText("Cola")).not.toBeInTheDocument();
  });
});

describe("NotFound", () => {
  it("renders 404 with default message", () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    );
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByText(
        "This table does not exist, or the link is invalid. Please ask a staff member for assistance.",
      ),
    ).toBeInTheDocument();
  });

  it("renders custom message when provided", () => {
    render(
      <MemoryRouter>
        <NotFound message="Custom error" />
      </MemoryRouter>,
    );
    expect(screen.getByText("Custom error")).toBeInTheDocument();
  });
});

describe("MenuItemCard", () => {
  it("renders with lazy image", () => {
    render(
      <MenuItemCard
        item={{
          id: "1",
          name: "Margherita",
          description: "Classic",
          price: 12.99,
          category: "Pizza",
          imageUrl: "/pizza.jpg",
          isAvailable: true,
        }}
      />,
    );

    const img = screen.getByAltText("Margherita");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("src", "/pizza.jpg");
  });

  it("shows unavailable badge when not available", () => {
    render(
      <MenuItemCard
        item={{
          id: "1",
          name: "Cola",
          description: null,
          price: 2.5,
          category: "Drinks",
          imageUrl: null,
          isAvailable: false,
        }}
      />,
    );

    expect(screen.getByText("Unavailable")).toBeInTheDocument();
  });
});

describe("CategoryTabs", () => {
  it("changes active tab on click", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();

    render(
      <CategoryTabs
        categories={["All", "Pizza", "Drinks"]}
        active="All"
        onChange={onChange}
      />,
    );

    await user.click(screen.getByText("Pizza"));
    expect(onChange).toHaveBeenCalledWith("Pizza");
  });
});

describe("Responsive", () => {
  const widths = [320, 375, 414];

  widths.forEach((width) => {
    it(`renders menu correctly at ${width}px width`, async () => {
      window.innerWidth = width;
      window.dispatchEvent(new Event("resize"));

      mockFetchPublicMenu.mockResolvedValueOnce(mockPublicMenuResponse);
      renderMenuView();

      await screen.findByText("Test Branch");
      expect(screen.getByText("Table 5")).toBeInTheDocument();
      expect(screen.getByText("Margherita")).toBeInTheDocument();
      expect(screen.getByText("Drinks")).toBeInTheDocument();
    });
  });

  it("ensures category tab buttons have adequate touch targets", () => {
    render(
      <CategoryTabs
        categories={["All", "Pizza", "Drinks"]}
        active="All"
        onChange={vi.fn()}
      />,
    );

    const buttons = screen.getAllByRole("button");
    buttons.forEach((btn) => {
      expect(btn.className).toContain("min-h-[44px]");
    });
  });
});