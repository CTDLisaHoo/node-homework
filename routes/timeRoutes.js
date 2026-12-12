const express = require("express");
const timeController = require("../controllers/timeController");

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Time
 *     description: Time and request utility endpoints
 */

/**
 * @swagger
 * /api/time:
 *   get:
 *     summary: Get current server time
 *     tags: [Time]
 *     responses:
 *       200:
 *         description: Current server time retrieved successfully
 */
router.get("/time", timeController.getTime);

/**
 * @swagger
 * /api/echo:
 *   post:
 *     summary: Echo request body
 *     tags: [Time]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: true
 *           example:
 *             message: Hello Node.js
 *     responses:
 *       200:
 *         description: Request body returned successfully
 */
router.post("/echo", timeController.echoBody);

module.exports = router;
