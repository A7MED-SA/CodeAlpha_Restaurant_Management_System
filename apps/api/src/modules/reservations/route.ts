import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/auth";
import { authorize } from "../../middlewares/authorize";
import { branchScope } from "../../middlewares/branchScope";
import { createReservationSchema, reservationParamsSchema } from "./schema.zod";
import * as reservationController from "./controller";

const router = Router();

router.use(authenticate);
router.use(branchScope);

/**
 * @swagger
 * /reservations:
 *   get:
 *     tags: [Reservations]
 *     summary: List reservations (optionally filtered by date)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter by date (YYYY-MM-DD). Defaults to today.
 *     responses:
 *       200:
 *         description: List of reservations
 *       401:
 *         description: Unauthorized
 */
router.get("/", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), reservationController.listReservations);

/**
 * @swagger
 * /reservations:
 *   post:
 *     tags: [Reservations]
 *     summary: Create a new reservation
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [tableId, customerName, phoneNumber, numberOfGuests, reservationDate]
 *             properties:
 *               tableId:
 *                 type: string
 *                 format: uuid
 *               customerName:
 *                 type: string
 *                 minLength: 2
 *                 example: Ahmed Ali
 *               phoneNumber:
 *                 type: string
 *                 pattern: '^01[0-2,5]{1}[0-9]{8}$'
 *                 example: 01012345678
 *               numberOfGuests:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 20
 *               reservationDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       201:
 *         description: Reservation created
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Table already reserved for this time
 */
router.post("/", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), validate(createReservationSchema), reservationController.createReservation);

/**
 * @swagger
 * /reservations/{id}/cancel:
 *   put:
 *     tags: [Reservations]
 *     summary: Cancel a confirmed reservation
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
 *         description: Reservation cancelled
 *       400:
 *         description: Cannot cancel a completed reservation
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Reservation not found
 */
router.put("/:id/cancel", authorize("WAITER", "BRANCH_MANAGER", "SUPER_ADMIN"), validate(reservationParamsSchema), reservationController.cancelReservation);

export default router;
