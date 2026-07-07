import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchMenu,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  type MenuItem,
} from "../services/menuService";
import { fetchInventory, type InventoryItem } from "../services/inventoryService";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { MenuItemForm } from "../components/Menu/MenuItemForm";
import { showToast } from "../components/ui/Toast";
import { extractError } from "../utils/error";
import { useAuth } from "../hooks/useAuth";


const CATEGORIES = ["All", "Appetizer", "Main Course", "Dessert", "Beverage", "Sides", "Specials"];

export function Menu() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeCategory, setActiveCategory] = useState("All");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const { data: menuItems = [], isLoading: menuLoading } = useQuery({
    queryKey: ["menu"],
    queryFn: fetchMenu,
  });

  const { data: inventoryItems = [] } = useQuery({
    queryKey: ["inventory"],
    queryFn: fetchInventory,
  });

  const createMutation = useMutation({
    mutationFn: createMenuItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
      setIsCreateOpen(false);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof updateMenuItem>[1] }) =>
      updateMenuItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
      setEditingItem(null);
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: string; isAvailable: boolean }) =>
      updateMenuItem(id, { isAvailable }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMenuItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["menu"] });
    },
    onError: (error) => {
      showToast(extractError(error), "error");
    },
  });

  const filteredItems = useMemo(
    () =>
      activeCategory === "All"
        ? menuItems
        : menuItems.filter((item) => item.category === activeCategory),
    [menuItems, activeCategory]
  );

  function getFormDefaults(item: MenuItem) {
    return {
      name: item.name,
      description: item.description ?? "",
      price: Number(item.price),
      category: item.category,
      imageUrl: item.imageUrl ?? "",
      ingredients: item.ingredients.map((ing) => ({
        inventoryItemId: ing.inventoryItemId,
        quantityUsed: Number(ing.quantityUsed),
      })),
    };
  }

  const columns: Column<MenuItem>[] = [
    { key: "name", header: "Name" },
    {
      key: "category",
      header: "Category",
      render: (item) => <Badge variant="neutral">{item.category}</Badge>,
    },
    {
      key: "price",
      header: "Price",
      render: (item) => `EGP ${Number(item.price).toFixed(2)}`,
    },
    {
      key: "isAvailable",
      header: "Available",
      render: (item) => (
        <Badge variant={item.isAvailable ? "success" : "danger"}>
          {item.isAvailable ? "Yes" : "No"}
        </Badge>
      ),
    },
    {
      key: "ingredients",
      header: "Ingredients",
      render: (item) => (
        <span className="text-secondary-500">{item.ingredients.length}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) =>
        user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
          <div className="flex gap-3">
            <button
              onClick={() =>
                toggleAvailabilityMutation.mutate({
                  id: item.id,
                  isAvailable: !item.isAvailable,
                })
              }
              className="text-xs font-semibold text-secondary-500 hover:text-secondary-700 transition-pharaoh cursor-pointer"
              title={item.isAvailable ? "Hide from menu" : "Show on menu"}
            >
              {item.isAvailable ? "Hide" : "Show"}
            </button>
            <button
              onClick={() => setEditingItem(item)}
              className="text-xs font-semibold text-primary-600 hover:text-primary-800 transition-pharaoh cursor-pointer"
            >
              Edit
            </button>
            <button
              onClick={() => {
                if (confirm("Delete this menu item?")) {
                  deleteMutation.mutate(item.id);
                }
              }}
              className="text-xs font-semibold text-crimson hover:text-red-800 transition-pharaoh cursor-pointer"
            >
              Delete
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-8 animate-reveal-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-serif font-bold text-secondary-900">Menu Management</h1>
          <p className="text-sm text-secondary-500 mt-1">Manage menu items, categories, and ingredients</p>
          <div className="h-0.5 w-10 bg-primary-500 mt-3" />
        </div>
        {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="btn-royal cursor-pointer"
          >
            Add Menu Item
          </button>
        ) : null}
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-secondary-200">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-pharaoh cursor-pointer ${
              activeCategory === cat
                ? "border-primary-500 text-primary-600"
                : "border-transparent text-secondary-400 hover:text-secondary-600"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {menuLoading ? (
        <div className="text-center py-12 text-secondary-500 font-medium animate-pulse">Loading menu...</div>
      ) : (
        <div className="stela-card overflow-hidden">
          <DataTable
            columns={columns}
            data={filteredItems}
            keyExtractor={(item) => item.id}
            emptyMessage="No menu items in this category."
          />
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Add Menu Item">
        <MenuItemForm
          inventoryItems={inventoryItems as InventoryItem[]}
          onSubmit={(data) => createMutation.mutate(data)}
          onCancel={() => setIsCreateOpen(false)}
          isLoading={createMutation.isPending}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={!!editingItem} onClose={() => setEditingItem(null)} title="Edit Menu Item">
        {editingItem && (
          <MenuItemForm
            initialData={getFormDefaults(editingItem)}
            inventoryItems={inventoryItems as InventoryItem[]}
            onSubmit={(data) => updateMutation.mutate({ id: editingItem.id, data })}
            onCancel={() => setEditingItem(null)}
            isLoading={updateMutation.isPending}
          />
        )}
      </Modal>
    </div>
  );
}
