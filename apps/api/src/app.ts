import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { errorHandler } from "./middlewares/errorHandler";
import authRoutes from "./modules/auth/route";
import { branchRoutes, userRoutes } from "./modules/branches/route";
import inventoryRoutes from "./modules/inventory/route";
import menuRoutes from "./modules/menu/route";
import tableRoutes from "./modules/tables/route";
import orderRoutes from "./modules/orders/route";
import reservationRoutes from "./modules/reservations/route";
import reportRoutes from "./modules/reports/route";

const app = express();

const allowedOrigins = env.CORS_ALLOWED_ORIGIN.split(",").map((s) => s.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.json({ success: true, message: "OK" });
});

app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api/v1/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/branches", branchRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/menu", menuRoutes);
app.use("/api/v1/tables", tableRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/reservations", reservationRoutes);
app.use("/api/v1/reports", reportRoutes);

app.use(errorHandler);

export default app;
