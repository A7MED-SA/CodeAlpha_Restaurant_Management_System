import apiClient from "./apiClient";

export interface Ingredient {
  id: string;
  inventoryItemId: string;
  quantityUsed: number;
  inventoryItem: {
    id: string;
    itemName: string;
    unit: string;
  };
}

export interface MenuItem {
  id: string;
  branchId: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  isAvailable: boolean;
  imageUrl: string | null;
  ingredients: Ingredient[];
  createdAt: string;
}

export async function fetchMenu(): Promise<MenuItem[]> {
  const { data } = await apiClient.get("/menu");
  return data.data;
}

export async function createMenuItem(item: {
  name: string;
  description?: string;
  price: number;
  category: string;
  imageUrl?: string;
  ingredients: { inventoryItemId: string; quantityUsed: number }[];
}): Promise<MenuItem> {
  const { data } = await apiClient.post("/menu", item);
  return data.data;
}

export async function updateMenuItem(
  id: string,
  item: {
    name?: string;
    description?: string;
    price?: number;
    category?: string;
    isAvailable?: boolean;
    imageUrl?: string;
    ingredients?: { inventoryItemId: string; quantityUsed: number }[];
  }
): Promise<MenuItem> {
  const { data } = await apiClient.put(`/menu/${id}`, item);
  return data.data;
}

export async function deleteMenuItem(id: string): Promise<void> {
  await apiClient.delete(`/menu/${id}`);
}
