import apiClient from "./apiClient";
import type { CreateBranchInput, UpdateBranchInput } from "shared-types";

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

export interface BranchSummary {
  id: string;
  name: string;
  isActive: boolean;
  activeOrdersCount: number;
  todaySalesTotal: number;
  todayOrdersCount: number;
}

export async function fetchBranches(): Promise<Branch[]> {
  const { data } = await apiClient.get("/branches");
  return data.data;
}

export async function fetchBranchSummary(id: string): Promise<BranchSummary> {
  const { data } = await apiClient.get(`/branches/${id}/summary`);
  return data.data;
}

export async function createBranch(input: CreateBranchInput): Promise<Branch> {
  const { data } = await apiClient.post("/branches", input);
  return data.data;
}

export async function updateBranch(id: string, input: UpdateBranchInput): Promise<Branch> {
  const { data } = await apiClient.put(`/branches/${id}`, input);
  return data.data;
}

export async function toggleBranchActive(
  id: string,
  force?: boolean
): Promise<Branch | { requiresConfirmation: true; activeOrders: number }> {
  const { data } = await apiClient.patch(`/branches/${id}/toggle-active`, { force });
  return data.data;
}
