import apiClient from "./apiClient";

export interface InventoryItem {
  id: string;
  branchId: string;
  itemName: string;
  unit: string;
  quantityInStock: number;
  reorderThreshold: number;
  supplier: string | null;
  lastRestockedAt: string | null;
}

export async function fetchInventory(): Promise<InventoryItem[]> {
  const { data } = await apiClient.get("/inventory");
  return data.data;
}

export async function fetchInventoryAlerts(): Promise<InventoryItem[]> {
  const { data } = await apiClient.get("/inventory/alerts");
  return data.data;
}

export async function createInventoryItem(item: {
  itemName: string;
  unit: string;
  quantityInStock: number;
  reorderThreshold: number;
  supplier?: string;
}): Promise<InventoryItem> {
  const { data } = await apiClient.post("/inventory", item);
  return data.data;
}

export async function updateInventoryItem(
  id: string,
  item: {
    itemName?: string;
    unit?: string;
    quantityInStock?: number;
    reorderThreshold?: number;
    supplier?: string;
  }
): Promise<InventoryItem> {
  const { data } = await apiClient.put(`/inventory/${id}`, item);
  return data.data;
}
