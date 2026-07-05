const API_URL = import.meta.env.VITE_API_URL;

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  isAvailable: boolean;
  imageUrl: string | null;
}

export interface PublicMenuResponse {
  branchName: string;
  tableName: string;
  categories: string[];
  items: PublicMenuItem[];
}

export async function fetchPublicMenu(qrToken: string): Promise<PublicMenuResponse> {
  const res = await fetch(`${API_URL}/menu/public/${qrToken}`);
  if (!res.ok) {
    if (res.status === 404) throw new Error("NOT_FOUND");
    throw new Error("SERVER_ERROR");
  }
  const body = await res.json();
  return body.data as PublicMenuResponse;
}
