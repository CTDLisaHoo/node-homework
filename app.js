//app.js
require("dotenv").config();

const prisma = require("./db/prisma");
const express = require("express");

const timeRouter = require("./routes/timeRoutes");
const userRouter = require("./routes/userRoutes");
const taskRouter = require("./routes/taskRoutes");
const analyticsRouter = require("./routes/analyticsRoutes");

const notFound = require("./middleware/not-found");
const errorHandler = require("./middleware/error-handler");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const cookieParser = require("cookie-parser");

const helmet = require("helmet");
const { xss } = require("express-xss-sanitizer");
const rateLimiter = require("express-rate-limit");

const cors = require("cors");

const app = express();

app.set("trust proxy", 1);

const allowedOrigins = [
  "http://localhost:3001",
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-CSRF-TOKEN"]
}));


app.use(
  rateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 100,
  }),
);

app.use(helmet());

app.use(express.json({ limit: "1mb" }));

app.use(cookieParser());

app.use(xss());

// Swagger API Documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {

    swaggerOptions: {
      withCredentials: true,

      requestInterceptor: async (req) => {
        const method = req.method?.toUpperCase();

        if (
          ["POST", "PATCH", "PUT", "DELETE"].includes(method)
        ) {
          try {
            const response = await fetch(
              "/api/users/csrf-token",
              {
                method: "GET",
                credentials: "include"
              }
            );

            if (response.ok) {
              const data = await response.json();

              if (data.csrfToken) {
                req.headers = req.headers || {};

                req.headers["X-CSRF-TOKEN"] =
                  data.csrfToken;

                sessionStorage.setItem(
                  "csrfToken",
                  data.csrfToken
                );
              }
            }
          } catch (error) {
            console.error("CSRF synchronization failed:", error);
          }
        }

        return req;
      },

      responseInterceptor: (res) => {
        try {
          const data = JSON.parse(res.text || "{}");

          if (data.csrfToken) {
            sessionStorage.setItem(
              "csrfToken",
              data.csrfToken
            );
          }
        } catch (error) {
          // Ignore non-JSON responses.
        }

        return res;
      }
    }
  })
);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to Node Homework API!",
    status: "success",
    endpoints: {
      health: "/health",
      users: "/api/users",
      tasks: "/api/tasks",
      analytics: "/api/analytics"
    }
  });
});

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Check API and database health
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server and database are connected
 *         content:
 *           application/json:
 *             example:
 *               status: ok
 *               db: connected
 *       500:
 *         description: Database connection failed
 */
app.get('/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'not connected', error: err.message });
  }
});

app.post("/testpost", (req, res) => {
  res.status(200).json({
    message: "POST route works",
  });
});

app.use("/api", timeRouter);
app.use("/api/users", userRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/analytics", analyticsRouter);

app.get("/problem", (req, res, next) => {
  next(new Error("Something went wrong."));
});

app.use(notFound);

app.use(errorHandler);

const port = process.env.PORT || 3000;

const server = app.listen(port, "0.0.0.0", (error) => {
  if (error) {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use.`);
    } else {
      console.error("Server startup error:", error);
    }
    process.exit(1);
    return;
  }

  console.log(`Server is listening on port ${port}...`);
});

let isShuttingDown = false;

async function shutdown(code = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log("Shutting down gracefully...");

  try {
    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
    console.log("HTTP server closed.");

    await prisma.$disconnect();
    console.log("Prisma disconnected");

  } catch (err) {
    console.error("Error during shutdown:", err);
    code = 1;
  } finally {
    process.exit(code);
  }
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("UNHANDLED REJECTION:", reason);
});

module.exports = { app, server };