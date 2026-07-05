import apiClient from "./apiClient";

export interface Table {
  id: string;
  branchId: string;
  tableNumber: number;
  capacity: number;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED";
  qrCodeUrl: string | null;
  qrToken: string;
}

export async function fetchTables(): Promise<Table[]> {
  const { data } = await apiClient.get("/tables");
  return data.data;
}

export async function createTable(input: {
  tableNumber: number;
  capacity: number;
}): Promise<Table> {
  const { data } = await apiClient.post("/tables", input);
  return data.data;
}

export async function updateTable(
  id: string,
  input: { tableNumber?: number; capacity?: number }
): Promise<Table> {
  const { data } = await apiClient.put(`/tables/${id}`, input);
  return data.data;
}

export async function updateTableStatus(
  id: string,
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED"
): Promise<Table> {
  const { data } = await apiClient.patch(`/tables/${id}/status`, { status });
  return data.data;
}

export async function fetchQRCodeBlob(id: string): Promise<Blob> {
  const { data } = await apiClient.get(`/tables/${id}/qrcode`, { responseType: "blob" });
  return data as Blob;
}
