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
      render: (item) => `$${Number(item.price).toFixed(2)}`,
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
          <div className="flex gap-2">
            <button
              onClick={() =>
                toggleAvailabilityMutation.mutate({
                  id: item.id,
                  isAvailable: !item.isAvailable,
                })
              }
              className="text-sm text-secondary-600 hover:text-secondary-800 font-medium"
              title={item.isAvailable ? "Hide from menu" : "Show on menu"}
            >
              {item.isAvailable ? "Hide" : "Show"}
            </button>
            <button
              onClick={() => setEditingItem(item)}
              className="text-sm text-primary-600 hover:text-primary-800 font-medium"
            >
              Edit
            </button>
            <button
              onClick={() => {
                if (confirm("Delete this menu item?")) {
                  deleteMutation.mutate(item.id);
                }
              }}
              className="text-sm text-red-600 hover:text-red-800 font-medium"
            >
              Delete
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-secondary-900">Menu Management</h1>
          <p className="mt-1 text-sm text-secondary-600">Manage menu items, categories, and ingredients.</p>
        </div>
        {user?.role === "SUPER_ADMIN" || user?.role === "BRANCH_MANAGER" ? (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-md hover:bg-primary-700 transition-colors"
          >
            Add Menu Item
          </button>
        ) : null}
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1 mb-6 bg-secondary-100 p-1 rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
              activeCategory === cat
                ? "bg-white text-secondary-900 shadow-sm"
                : "text-secondary-600 hover:text-secondary-900"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {menuLoading ? (
        <div className="text-center py-12 text-secondary-500">Loading menu...</div>
      ) : (
        <div className="bg-white rounded-lg border border-secondary-200 shadow-sm">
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
