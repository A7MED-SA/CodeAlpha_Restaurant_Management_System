import apiClient from "./apiClient";
import type { CreateReservationInput, Reservation } from "shared-types";

export async function fetchReservations(date?: string): Promise<Reservation[]> {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  const { data } = await apiClient.get<{ success: boolean; data: Reservation[] }>(
    `/reservations?${params.toString()}`
  );
  return data.data;
}

export async function createReservation(input: CreateReservationInput): Promise<Reservation> {
  const { data } = await apiClient.post<{ success: boolean; data: Reservation }>(
    "/reservations",
    input
  );
  return data.data;
}

export async function cancelReservation(id: string): Promise<Reservation> {
  const { data } = await apiClient.put<{ success: boolean; data: Reservation }>(
    `/reservations/${id}/cancel`
  );
  return data.data;
}
