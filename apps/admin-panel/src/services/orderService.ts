import apiClient from "./apiClient";
import type { CreateOrderInput, UpdateOrderStatusInput, AddItemsToOrderInput, Order, OrderListItem } from "shared-types";

const BASE = "/orders";

export async function fetchOrders(statusFilter?: string): Promise<OrderListItem[]> {
  const params = new URLSearchParams();
  if (statusFilter) params.set("status", statusFilter);
  const response = await apiClient.get<{ success: boolean; data: OrderListItem[] }>(`${BASE}?${params.toString()}`);
  return response.data.data;
}

export async function fetchOrderDetails(orderId: string): Promise<Order> {
  const response = await apiClient.get<{ success: boolean; data: Order }>(`${BASE}/${orderId}`);
  return response.data.data;
}

export async function createOrder(data: CreateOrderInput): Promise<Order> {
  const response = await apiClient.post<{ success: boolean; data: Order }>(BASE, data);
  return response.data.data;
}

export async function updateOrderStatus(orderId: string, data: UpdateOrderStatusInput): Promise<Order> {
  const response = await apiClient.put<{ success: boolean; data: Order }>(`${BASE}/${orderId}/status`, data);
  return response.data.data;
}

export async function addItemsToOrder(orderId: string, data: AddItemsToOrderInput): Promise<Order> {
  const response = await apiClient.post<{ success: boolean; data: Order }>(`${BASE}/${orderId}/items`, data);
  return response.data.data;
}

export async function cancelOrder(orderId: string): Promise<void> {
  await apiClient.delete(`${BASE}/${orderId}`);
}