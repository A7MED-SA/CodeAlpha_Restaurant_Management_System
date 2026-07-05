import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import {
  createMenuItemSchema,
  updateMenuItemSchema,
  deleteMenuItemSchema,
  publicMenuSchema,
} from "./schema.zod";
import * as menuController from "./controller";

const router = Router();

/**
 * @swagger
 * /menu/public/{qrToken}:
 *   get:
 *     tags: [Menu]
 *     summary: Get public menu for a table (no auth required)
 *     parameters:
 *       - in: path
 *         name: qrToken
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Public menu with branch info and items by category
 *       404:
 *         description: Invalid QR token
 */
router.get("/public/:qrToken", validate(publicMenuSchema), menuController.getPublicMenu);

router.use(authenticate);

/**
 * @swagger
 * /menu:
 *   get:
 *     tags: [Menu]
 *     summary: List menu items for the current branch
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of menu items
 *       401:
 *         description: Unauthorized
 */
router.get("/", authorize("SUPER_ADMIN", "BRANCH_MANAGER", "WAITER", "KITCHEN"), branchScope, menuController.listMenu);

/**
 * @swagger
 * /menu:
 *   post:
 *     tags: [Menu]
 *     summary: Create a new menu item with ingredients
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, category, ingredients]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Margherita Pizza
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *                 example: 12.99
 *               category:
 *                 type: string
 *                 example: Main Course
 *               imageUrl:
 *                 type: string
 *                 format: uri
 *               ingredients:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [inventoryItemId, quantityUsed]
 *                   properties:
 *                     inventoryItemId:
 *                       type: string
 *                       format: uuid
 *                     quantityUsed:
 *                       type: number
 *                       example: 2
 *     responses:
 *       201:
 *         description: Menu item created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.post("/", authorize("SUPER_ADMIN", "BRANCH_MANAGER"), branchScope, validate(createMenuItemSchema), menuController.createItem);

/**
 * @swagger
 * /menu/{id}:
 *   put:
 *     tags: [Menu]
 *     summary: Update a menu item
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
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               category:
 *                 type: string
 *               isAvailable:
 *                 type: boolean
 *               imageUrl:
 *                 type: string
 *               ingredients:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     inventoryItemId:
 *                       type: string
 *                       format: uuid
 *                     quantityUsed:
 *                       type: number
 *     responses:
 *       200:
 *         description: Menu item updated
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.put("/:id", authorize("SUPER_ADMIN", "BRANCH_MANAGER"), branchScope, validate(updateMenuItemSchema), menuController.updateItem);

/**
 * @swagger
 * /menu/{id}:
 *   delete:
 *     tags: [Menu]
 *     summary: Delete a menu item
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
 *         description: Menu item deleted
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
router.delete("/:id", authorize("SUPER_ADMIN", "BRANCH_MANAGER"), branchScope, validate(deleteMenuItemSchema), menuController.deleteItem);

export default router;
