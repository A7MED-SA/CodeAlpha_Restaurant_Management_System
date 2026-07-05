import QRCode from "qrcode";
import { env } from "../config/env";

export async function generateTableQR(qrToken: string): Promise<Buffer> {
  const publicMenuUrl = `${env.CUSTOMER_MENU_APP_URL}/menu/${qrToken}`;
  return QRCode.toBuffer(publicMenuUrl, { type: "png", width: 400 });
}
