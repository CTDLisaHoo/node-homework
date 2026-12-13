//routes/analyticsRoutes.js

const express = require("express");
const analyticsController = require("../controllers/analyticsController");
const jwtMiddleware = require("../middleware/jwtMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(jwtMiddleware);
router.use(adminMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Analytics
 *     description: User and task analytics
 */

/**
 * @swagger
 * /api/analytics/users:
 *   get:
 *     summary: Get users with statistics
 *     tags: [Analytics]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Users and statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/users", analyticsController.getUsersWithStats);

/**
 * @swagger
 * /api/analytics/users/{id}:
 *   get:
 *     summary: Get analytics for a specific user
 *     tags: [Analytics]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     responses:
 *       200:
 *         description: User analytics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 */
router.get("/users/:id", analyticsController.getUserAnalytics);

/**
 * @swagger
 * /api/analytics/tasks/search:
 *   get:
 *     summary: Search tasks
 *     description: Search tasks using a query of at least 2 characters. No request body required.
 *     tags: [Analytics]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         description: Search keyword (minimum 2 characters)
 *         schema:
 *           type: string
 *           minLength: 2
 *         example: homework
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
 *       400:
 *         description: Search query must be at least 2 characters long
 *       401:
 *         description: Unauthorized
 */
router.get("/tasks/search", analyticsController.searchTasks);

module.exports = router;
