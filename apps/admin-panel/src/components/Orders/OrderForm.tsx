import { useState, useMemo } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Modal } from "../ui/Modal";
import { Badge } from "../ui/Badge";
import { fetchMenu, type MenuItem } from "../../services/menuService";
import { createOrder } from "../../services/orderService";
import type { CartItem, CreateOrderInput } from "shared-types";

interface OrderFormProps {
  tableId: string;
  tableNumber: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export function OrderForm({ tableId, tableNumber, onSuccess, onCancel }: OrderFormProps) {
  const queryClient = useQueryClient();

  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data: menuItems = [], isLoading } = useQuery({
    queryKey: ["menu"],
    queryFn: fetchMenu,
  });

  const categories = useMemo(() => {
    const cats = [...new Set(menuItems.filter(m => m.isAvailable).map(m => m.category))];
    return ["All", ...cats.sort()];
  }, [menuItems]);

  const filteredItems = menuItems.filter(item => {
    if (!item.isAvailable) return false;
    return activeCategory === "All" || item.category === activeCategory;
  });

  const total = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  function addToCart(item: MenuItem) {
    setCart(prev => {
      const existing = prev.find(c => c.menuItemId === item.id);
      if (existing) {
        return prev.map(c => c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { menuItemId: item.id, name: item.name, quantity: 1, unitPrice: Number(item.price) }];
    });
  }

  function updateQuantity(menuItemId: string, delta: number) {
    setCart(prev => {
      const item = prev.find(c => c.menuItemId === menuItemId);
      if (!item) return prev;
      const newQty = item.quantity + delta;
      if (newQty <= 0) return prev.filter(c => c.menuItemId !== menuItemId);
      return prev.map(c => c.menuItemId === menuItemId ? { ...c, quantity: newQty } : c);
    });
  }

  function removeFromCart(menuItemId: string) {
    setCart(prev => prev.filter(c => c.menuItemId !== menuItemId));
  }

  const createMutation = useMutation({
    mutationFn: (data: CreateOrderInput) => createOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      onSuccess();
    },
    onError: (err: any) => {
      const message = err.response?.data?.message || "Failed to create order";
      setError(message);
    },
  });

  function onSubmit() {
    setError(null);
    createMutation.mutate({ tableId, items: cart.map(({ menuItemId, quantity, notes }) => ({ menuItemId, quantity, notes })) });
  }

  if (isLoading) {
    return (
      <Modal isOpen={true} onClose={onCancel} title={`New Order - Table ${tableNumber}`}>
        <div className="text-center py-8 text-secondary-500">Loading menu...</div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={true} onClose={onCancel} title={`New Order - Table ${tableNumber}`} size="lg">
      <form onSubmit={e => { e.preventDefault(); onSubmit(); }} className="space-y-4">
        {error && (
          <div className="p-3 text-sm text-red-600 bg-red-50 rounded-md" role="alert">
            {error}
          </div>
        )}

        {/* Menu Browser */}
        <div className="border rounded-lg overflow-hidden max-h-96 flex flex-col">
          <div className="border-b bg-secondary-50 px-4 py-2 overflow-x-auto">
            <nav className="flex gap-2 whitespace-nowrap" role="tablist" aria-label="Menu categories">
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    activeCategory === cat
                      ? "bg-primary-600 text-white"
                      : "text-secondary-600 hover:bg-secondary-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredItems.length === 0 ? (
              <div className="col-span-full text-center py-8 text-secondary-500">
                No items available in this category
              </div>
            ) : (
              filteredItems.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addToCart(item)}
                  className="text-left p-3 border rounded-lg hover:bg-secondary-50 transition-colors"
                >
                  <div className="font-medium text-secondary-900">{item.name}</div>
                  {item.description && <div className="text-sm text-secondary-500 mt-1 line-clamp-2">{item.description}</div>}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-semibold text-primary-600">${Number(item.price).toFixed(2)}</span>
                    <Badge variant="success">Add</Badge>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Cart */}
        <div className="border rounded-lg p-4 bg-secondary-50">
          <h3 className="font-semibold text-secondary-900 mb-3">Order Summary</h3>
          {cart.length === 0 ? (
            <p className="text-secondary-500 text-center py-4">No items added yet</p>
          ) : (
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {cart.map(item => (
                <div key={item.menuItemId} className="bg-white p-3 rounded border flex flex-col sm:flex-row sm:items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-secondary-900 truncate">{item.name}</div>
                    <div className="text-sm text-secondary-500">${item.unitPrice.toFixed(2)} each</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.menuItemId, -1)}
                      className="w-8 h-8 rounded border flex items-center justify-center hover:bg-secondary-100"
                      aria-label="Decrease quantity"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" /></svg>
                    </button>
                    <span className="w-10 text-center font-medium">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.menuItemId, 1)}
                      className="w-8 h-8 rounded border flex items-center justify-center hover:bg-secondary-100"
                      aria-label="Increase quantity"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.menuItemId)}
                      className="w-8 h-8 rounded text-red-600 hover:bg-red-50 flex items-center justify-center"
                      aria-label="Remove item"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <div className="sm:w-24 text-right font-semibold text-secondary-900">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 pt-4 border-t flex justify-between items-center">
            <span className="text-lg font-semibold text-secondary-900">Total: ${total.toFixed(2)}</span>
            <button
              type="submit"
              disabled={cart.length === 0 || createMutation.isPending}
              className="px-6 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createMutation.isPending ? "Creating..." : `Place Order - $${total.toFixed(2)}`}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}