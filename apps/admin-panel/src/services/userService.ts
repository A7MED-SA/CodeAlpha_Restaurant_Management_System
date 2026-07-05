import apiClient from "./apiClient";
import type { CreateUserFormInput, UpdateUserFormInput } from "shared-types";

export interface User {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "BRANCH_MANAGER" | "WAITER" | "KITCHEN";
  branchId: string | null;
  createdAt: string;
}

export async function fetchUsers(): Promise<User[]> {
  const { data } = await apiClient.get("/users");
  return data.data;
}

export async function createUser(input: CreateUserFormInput): Promise<User> {
  const { data } = await apiClient.post("/users", input);
  return data.data;
}

export async function updateUser(id: string, input: UpdateUserFormInput): Promise<User> {
  const { data } = await apiClient.put(`/users/${id}`, input);
  return data.data;
}

export async function deactivateUser(id: string): Promise<void> {
  await apiClient.delete(`/users/${id}`);
}
