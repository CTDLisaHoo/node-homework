// routes/userRoutes.js

const express = require("express");
const router = express.Router();

const {
  register,
  logon,
  googleLogon,
  logoff,
  show,
  adminShow,
  getCsrfToken
} = require("../controllers/userController");

const jwtMiddleware = require("../middleware/jwtMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

/**
 * @swagger
 * tags:
 *   - name: Users
 *     description: User authentication and account management
 */

/**
 * @swagger
 * /api/users/register:
 *   post:
 *     summary: Register a new user
 *     description: Creates a USER account and three welcome tasks. Use a real reCAPTCHA token in production or the testing header in development.
 *     tags: [Users]
 *     parameters:
 *       - in: header
 *         name: X-Recaptcha-Test
 *         required: false
 *         schema:
 *           type: string
 *         description: Development-only testing secret matching RECAPTCHA_BYPASS.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: Diana Lang
 *               email:
 *                 type: string
 *                 format: email
 *                 example: diana@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *               recaptchaToken:
 *                 type: string
 *                 description: Required for normal Google reCAPTCHA verification. Not needed when using the development bypass.
 *     responses:
 *       201:
 *         description: User registered successfully. JWT cookie and CSRF token returned.
 *       400:
 *         description: Validation failed, email already registered, or bot verification failed.
 */
router.post("/register", register);

/**
 * @swagger
 * /api/users/logon:
 *   post:
 *     summary: User login
 *     description: Authenticates a user and sets an HTTP-only JWT cookie.
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: diana@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: Password123!
 *     responses:
 *       200:
 *         description: Login successful. JWT cookie and CSRF token returned.
 *       400:
 *         description: Email and password are required.
 *       401:
 *         description: Invalid email or password.
 */
router.post("/logon", logon);

/**
 * @swagger
 * /api/users/csrf-token:
 *   get:
 *     summary: Get the current CSRF token
 *     description: Returns the CSRF token associated with the authenticated JWT cookie. Used to synchronize Swagger with an existing login session.
 *     tags: [Users]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: CSRF token retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 csrfToken:
 *                   type: string
 *       401:
 *         description: Unauthorized or invalid JWT.
 */
router.get(
  "/csrf-token",
  jwtMiddleware,
  getCsrfToken
);

/**
 * @swagger
 * /api/users/googleLogon:
 *   post:
 *     summary: Login using Google authentication
 *     description: Verifies Google authorization code and creates a USER account if necessary.
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *             properties:
 *               code:
 *                 type: string
 *                 description: Google OAuth authorization code.
 *     responses:
 *       200:
 *         description: Google login successful. JWT cookie and CSRF token returned.
 *       400:
 *         description: Google authorization code is required.
 *       401:
 *         description: Google authentication failed.
 */
router.post("/googleLogon", googleLogon);

/**
 * @swagger
 * /api/users/logoff:
 *   post:
 *     summary: Log out the authenticated user
 *     tags: [Users]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: header
 *         name: X-CSRF-TOKEN
 *         required: false
 *         schema:
 *           type: string
 *         description: CSRF token returned during login or registration, if required by your CSRF middleware.
 *     responses:
 *       200:
 *         description: User logged out successfully.
 *       401:
 *         description: Unauthorized.
 */
router.post("/logoff", jwtMiddleware, logoff);

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get my authenticated user profile
 *     description: Returns the profile of the currently authenticated USER or ADMIN.
 *     tags: [Users]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully.
 *       401:
 *         description: Unauthorized.
 *       404:
 *         description: User not found.
 */
router.get("/profile", jwtMiddleware, show);

/**
 * @swagger
 * /api/users/{id}:
 *   get:
 *     summary: Get a user by ID (Admin only)
 *     description: Allows an authenticated administrator to retrieve another user's basic information. Passwords and password hashes are never returned.
 *     tags: [Users]
 *     security:
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID of the user to retrieve.
 *         example: 3
 *     responses:
 *       200:
 *         description: User details retrieved successfully.
 *       400:
 *         description: Invalid user ID.
 *       401:
 *         description: Unauthorized.
 *       403:
 *         description: Admin access required.
 *       404:
 *         description: User not found.
 */
router.get(
  "/:id",
  jwtMiddleware,
  adminMiddleware,
  adminShow
);

module.exports = router;
