import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";

interface UseOrdersSocketParams {
  branchId?: string;
  token: string | null;
}

export function useOrdersSocket({ branchId, token }: UseOrdersSocketParams): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!branchId || !token) return;

    const socket: Socket = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { branchId, token },
      transports: ["websocket"],
    });

    socket.on("order:new", () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    });

    socket.on("order:statusUpdated", () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    });

    socket.on("inventory:lowStock", () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    });

    return () => {
      socket.disconnect();
    };
  }, [branchId, token, queryClient]);
}