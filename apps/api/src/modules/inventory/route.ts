import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import { createInventoryItemSchema, updateInventorySchema } from "./schema.zod";
import * as inventoryController from "./controller";

const router = Router();

router.use(authenticate);
router.use(authorize("SUPER_ADMIN", "BRANCH_MANAGER"));
router.use(branchScope);

/**
 * @swagger
 * /inventory:
 *   get:
 *     tags: [Inventory]
 *     summary: List all inventory items for the current branch
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of inventory items
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.get("/", inventoryController.listInventory);

/**
 * @swagger
 * /inventory/alerts:
 *   get:
 *     tags: [Inventory]
 *     summary: Get low-stock alerts for the current branch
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
router.get("/alerts", inventoryController.getAlerts);

/**
 * @swagger
 * /inventory:
 *   post:
 *     tags: [Inventory]
 *     summary: Create a new inventory item
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [itemName, unit, quantityInStock, reorderThreshold]
 *             properties:
 *               itemName:
 *                 type: string
 *                 example: Tomato Sauce
 *               unit:
 *                 type: string
 *                 example: kg
 *               quantityInStock:
 *                 type: number
 *                 example: 50
 *               reorderThreshold:
 *                 type: number
 *                 example: 10
 *               supplier:
 *                 type: string
 *                 example: Fresh Foods Co.
 *     responses:
 *       201:
 *         description: Inventory item created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.post("/", validate(createInventoryItemSchema), inventoryController.createItem);

/**
 * @swagger
 * /inventory/{id}:
 *   put:
 *     tags: [Inventory]
 *     summary: Update an inventory item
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
 *               itemName:
 *                 type: string
 *               unit:
 *                 type: string
 *               quantityInStock:
 *                 type: number
 *               reorderThreshold:
 *                 type: number
 *               supplier:
 *                 type: string
 *     responses:
 *       200:
 *         description: Inventory item updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.put("/:id", validate(updateInventorySchema), inventoryController.updateItem);

export default router;
