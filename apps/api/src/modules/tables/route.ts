import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import {
  createTableSchema,
  updateTableSchema,
  updateTableStatusSchema,
  tableParamsSchema,
} from "./schema.zod";
import * as tableController from "./controller";

const router = Router();

router.use(authenticate);
router.use(branchScope);

/**
 * @swagger
 * /tables:
 *   get:
 *     tags: [Tables]
 *     summary: List all tables for the current branch
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of tables
 *       401:
 *         description: Unauthorized
 */
router.get("/", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), tableController.listTables);

/**
 * @swagger
 * /tables:
 *   post:
 *     tags: [Tables]
 *     summary: Create a new table
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tableNumber, capacity]
 *             properties:
 *               tableNumber:
 *                 type: integer
 *                 example: 5
 *               capacity:
 *                 type: integer
 *                 maximum: 20
 *                 example: 4
 *     responses:
 *       201:
 *         description: Table created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.post("/", authorize("BRANCH_MANAGER", "SUPER_ADMIN"), validate(createTableSchema), tableController.createTable);

/**
 * @swagger
 * /tables/{id}/qrcode:
 *   get:
 *     tags: [Tables]
 *     summary: Get QR code image for a table
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: QR code SVG image
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Table not found
 */
router.get("/:id/qrcode", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), validate(tableParamsSchema), tableController.getQRCode);

/**
 * @swagger
 * /tables/{id}:
 *   put:
 *     tags: [Tables]
 *     summary: Update table details
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tableNumber:
 *                 type: integer
 *               capacity:
 *                 type: integer
 *                 maximum: 20
 *     responses:
 *       200:
 *         description: Table updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.put("/:id", authorize("BRANCH_MANAGER", "SUPER_ADMIN"), validate(updateTableSchema), tableController.updateTable);

/**
 * @swagger
 * /tables/{id}/status:
 *   patch:
 *     tags: [Tables]
 *     summary: Update table status (e.g., mark as occupied)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [AVAILABLE, OCCUPIED, RESERVED, OUT_OF_SERVICE]
 *     responses:
 *       200:
 *         description: Table status updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.patch("/:id/status", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), validate(updateTableStatusSchema), tableController.updateStatus);

export default router;
