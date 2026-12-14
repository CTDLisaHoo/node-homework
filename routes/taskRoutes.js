
// routes/taskRoutes.js

const express = require("express");
const taskController = require("../controllers/taskController");
const jwtMiddleware = require("../middleware/jwtMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const router = express.Router();

router.use(jwtMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Tasks
 *     description: Task management operations
 */

/**
 * @swagger
 * /api/tasks:
 *   post:
 *     summary: Create a task
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *         csrfAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *             properties:
 *               title:
 *                 type: string
 *                 example: Complete homework
 *               isCompleted:
 *                 type: boolean
 *                 example: false
 *               priority:
 *                 type: string
 *                 example: high
 *     responses:
 *       201:
 *         description: Task created successfully
 *       400:
 *         description: Invalid task data
 *       401:
 *         description: Unauthorized
 */
router.post("/", taskController.create);


/**
 * @swagger
 * /api/tasks/bulk:
 *   post:
 *     summary: Create multiple tasks
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *         csrfAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - tasks
 *             properties:
 *               tasks:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - title
 *                   properties:
 *                     title:
 *                       type: string
 *                     isCompleted:
 *                       type: boolean
 *                     priority:
 *                       type: string
 *           example:
 *             tasks:
 *               - title: Project Review
 *                 isCompleted: false
 *                 priority: high
 *               - title: Project Finish
 *                 isCompleted: false
 *                 priority: medium
 *     responses:
 *       201:
 *         description: Tasks created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 */
router.post("/bulk", taskController.bulkCreate);


/**
 * @swagger
 * /api/tasks/admin:
 *   get:
 *     summary: Get all tasks (Admin only)
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: find
 *         schema:
 *           type: string
 *         description: Search tasks by title
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [title, priority, createdAt, id, isCompleted]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get("/admin", adminMiddleware, taskController.adminIndex);

/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: Get tasks belonging to the authenticated user
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: find
 *         schema:
 *           type: string
 *         description: Search task titles
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [title, priority, createdAt, id, isCompleted]
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User has no tasks
 */
router.get("/", taskController.index);

/**
 * @swagger
 * /api/tasks/{id}:
 *   get:
 *     summary: Get a task by ID
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task retrieved successfully
 *       400:
 *         description: Invalid task ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Task not found
 *
 *   patch:
 *     summary: Update a task
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *         csrfAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *                 example: Updated homework
 *               isCompleted:
 *                 type: boolean
 *                 example: true
 *               priority:
 *                 type: string
 *                 example: high
 *     responses:
 *       200:
 *         description: Task updated successfully
 *       400:
 *         description: Invalid task data
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Task not found
 *
 *   delete:
 *     summary: Delete a task
 *     tags: [Tasks]
 *     security:
 *       - cookieAuth: []
 *         csrfAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Task not found
 */
router.get("/:id", taskController.show);
router.patch("/:id", taskController.update);
router.delete("/:id", taskController.deleteTask);

module.exports = router;
