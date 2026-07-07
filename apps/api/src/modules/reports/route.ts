import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import { dateParamSchema, dateRangeSchema, comparisonQuerySchema } from "./schema.zod";
import * as reportsController from "./controller";

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /reports/daily-sales:
 *   get:
 *     tags: [Reports]
 *     summary: Get daily sales summary
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format. Defaults to today.
 *     responses:
 *       200:
 *         description: Daily sales summary (totalSales, orderCount, avgOrderValue)
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.get("/daily-sales", authorize("BRANCH_MANAGER", "SUPER_ADMIN"), branchScope, validate(dateParamSchema), reportsController.dailySales);

/**
 * @swagger
 * /reports/top-items:
 *   get:
 *     tags: [Reports]
 *     summary: Get top-selling menu items
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: range
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d]
 *           default: 7d
 *         description: Time range for top items report
 *     responses:
 *       200:
 *         description: List of top items with sales count
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.get("/top-items", authorize("BRANCH_MANAGER", "SUPER_ADMIN"), branchScope, validate(dateRangeSchema), reportsController.topItems);

/**
 * @swagger
 * /reports/stock-alerts:
 *   get:
 *     tags: [Reports]
 *     summary: Get inventory stock alerts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of items below reorder threshold
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.get("/stock-alerts", authorize("BRANCH_MANAGER", "SUPER_ADMIN"), branchScope, reportsController.stockAlerts);

/**
 * @swagger
 * /reports/branches-comparison:
 *   get:
 *     tags: [Reports]
 *     summary: Compare sales across branches (SUPER_ADMIN only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date (YYYY-MM-DD)
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: End date (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Per-branch comparison data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions (SUPER_ADMIN only)
 */
router.get("/branches-comparison", authorize("SUPER_ADMIN"), validate(comparisonQuerySchema), reportsController.branchesComparison);

router.get("/financial-summary", authorize("SUPER_ADMIN", "BRANCH_MANAGER"), branchScope, validate(comparisonQuerySchema), reportsController.financialSummary);

export default router;
