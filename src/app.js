import express from "express";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";

import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";

import { env } from "./config/environment.js";
import { logger } from "./config/logger.js";

import { notFoundMiddleware } from "./middleware/notFound.middleware.js";

import { errorMiddleware } from "./middleware/error.middleware.js";

import apiRoutes from "./modules/crud.routes.js";

import authRoutes from "./modules/auth/auth.routes.js";
import habitRoutes from "./modules/habits/habit.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import analyticsRoutes from "./modules/transactions/analytics.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import documentRoutes from "./modules/documents/document.routes.js";
import deviceRoutes from "./modules/devices/device.routes.js";
import userRoutes from "./modules/users/user.routes.js";

const app = express();

// Root route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to MyLife API",
    application: "MyLife",
    version: "1.0.0",
    status: "running",
    environment: env.NODE_ENV,
    documentation: "/api-docs",
    health: {
      live: `${env.API_PREFIX}/health/live`,
      ready: `${env.API_PREFIX}/health/ready`,
    },
    timestamp: new Date().toISOString(),
  });
});

// Security headers
app.use(helmet());

// CORS
const allowedOrigins = env.CORS_ORIGINS.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Native mobile clients and server-to-server requests
      // generally do not send an Origin header.
      if (!origin) {
        return callback(null, true);
      }

      if (env.NODE_ENV === "development" || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },

    credentials: true,
  }),
);

// Request logging
app.use(
  pinoHttp({
    logger,
  }),
);

// Request body parsing
app.use(
  express.json({
    limit: "1mb",
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

// Swagger API documentation
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "MyLife API Documentation",
  }),
);

// Raw OpenAPI specification
app.get("/api-docs.json", (req, res) => {
  res.status(200).json(swaggerSpec);
});

// General API rate limiting
app.use(
  env.API_PREFIX,
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

// Health check - liveness
app.get(`${env.API_PREFIX}/health/live`, (req, res) => {
  res.status(200).json({
    success: true,
    message: "MyLife API is running",
    timestamp: new Date().toISOString(),
  });
});

// Health check - readiness
app.get(`${env.API_PREFIX}/health/ready`, (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  if (!databaseConnected) {
    return res.status(503).json({
      success: false,
      message: "Database is unavailable",
    });
  }

  res.status(200).json({
    success: true,
    message: "MyLife API is ready",
    database: "connected",
  });
});

app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/dashboard`, dashboardRoutes);
app.use(`${env.API_PREFIX}/transactions/analytics`, analyticsRoutes);
app.use(`${env.API_PREFIX}/habits`, habitRoutes);
app.use(`${env.API_PREFIX}/notifications`, notificationRoutes);
app.use(`${env.API_PREFIX}/documents`, documentRoutes);
app.use(`${env.API_PREFIX}/devices`, deviceRoutes);
app.use(`${env.API_PREFIX}/users`, userRoutes);

app.use(`${env.API_PREFIX}`, apiRoutes);

// 404 handling
app.use(notFoundMiddleware);

// Central error handling
app.use(errorMiddleware);

export default app;
