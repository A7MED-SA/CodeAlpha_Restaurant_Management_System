import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import {
  createBranchSchema,
  updateBranchSchema,
  toggleBranchSchema,
  branchSummarySchema,
  createUserSchema,
  updateUserSchema,
  userParamsSchema,
} from "./schema.zod";
import * as branchController from "./controller";

export const branchRoutes = Router();
export const userRoutes = Router();

branchRoutes.use(authenticate);

/**
 * @swagger
 * /branches:
 *   post:
 *     tags: [Branches]
 *     summary: Create a new branch
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, address, phone]
 *             properties:
 *               name:
 *                 type: string
 *                 example: Downtown Branch
 *               address:
 *                 type: string
 *                 example: 123 Main St, Cairo
 *               phone:
 *                 type: string
 *                 example: +201234567890
 *     responses:
 *       201:
 *         description: Branch created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
branchRoutes.post("/", authorize("SUPER_ADMIN"), validate(createBranchSchema), branchController.createBranch);

/**
 * @swagger
 * /branches:
 *   get:
 *     tags: [Branches]
 *     summary: List all branches
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of branches
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
branchRoutes.get("/", authorize("SUPER_ADMIN"), branchController.listBranches);

/**
 * @swagger
 * /branches/{id}/summary:
 *   get:
 *     tags: [Branches]
 *     summary: Get branch summary (active tables, active orders, today's revenue)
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
 *         description: Branch summary
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
branchRoutes.get("/:id/summary", authorize("SUPER_ADMIN", "BRANCH_MANAGER"), validate(branchSummarySchema), branchController.getBranchSummary);

/**
 * @swagger
 * /branches/{id}:
 *   put:
 *     tags: [Branches]
 *     summary: Update branch details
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
 *               address:
 *                 type: string
 *               phone:
 *                 type: string
 *     responses:
 *       200:
 *         description: Branch updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
branchRoutes.put("/:id", authorize("SUPER_ADMIN"), validate(updateBranchSchema), branchController.updateBranch);

/**
 * @swagger
 * /branches/{id}/toggle-active:
 *   patch:
 *     tags: [Branches]
 *     summary: Toggle branch active status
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
 *         description: Branch status toggled
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
branchRoutes.patch("/:id/toggle-active", authorize("SUPER_ADMIN"), validate(toggleBranchSchema), branchController.toggleBranchActive);

userRoutes.use(authenticate);
userRoutes.use(authorize("SUPER_ADMIN", "BRANCH_MANAGER"));
userRoutes.use(branchScope);

/**
 * @swagger
 * /users:
 *   get:
 *     tags: [Users]
 *     summary: List users in the current branch scope
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
userRoutes.post("/", validate(createUserSchema), branchController.createUser);
userRoutes.get("/", branchController.listUsers);

/**
 * @swagger
 * /users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Get user details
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
 *         description: User details
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
userRoutes.get("/:id", validate(userParamsSchema), branchController.getUser);

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     tags: [Users]
 *     summary: Update user details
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
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *               role:
 *                 type: string
 *                 enum: [BRANCH_MANAGER, WAITER, KITCHEN]
 *     responses:
 *       200:
 *         description: User updated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
userRoutes.put("/:id", validate(updateUserSchema), branchController.updateUser);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     tags: [Users]
 *     summary: Deactivate a user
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
 *         description: User deactivated
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Insufficient permissions
 */
userRoutes.delete("/:id", validate(userParamsSchema), branchController.deactivateUser);
