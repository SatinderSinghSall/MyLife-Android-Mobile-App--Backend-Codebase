import http from "node:http";

import app from "./app.js";

import { env } from "./config/environment.js";
import { logger } from "./config/logger.js";
import { connectDatabase } from "./config/database.js";

import {
  startReminderScheduler,
  stopReminderScheduler,
} from "./jobs/reminder.scheduler.js";

const startServer = async () => {
  try {
    // Connect database first
    await connectDatabase();

    const server = http.createServer(app);

    server.listen(env.PORT, "0.0.0.0", () => {
      logger.info(`MyLife API running on port ${env.PORT}`);

      logger.info(`Environment: ${env.NODE_ENV}`);

      logger.info(`API Prefix: ${env.API_PREFIX}`);
    });

    startReminderScheduler();

    const shutdown = async (signal) => {
      logger.info(`${signal} received. Shutting down...`);

      // Stop background reminder processing
      stopReminderScheduler();

      server.close(async () => {
        try {
          const mongoose = await import("mongoose");

          await mongoose.default.disconnect();

          logger.info("Database disconnected");

          process.exit(0);
        } catch (error) {
          logger.error({ err: error }, "Shutdown failed");

          process.exit(1);
        }
      });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.fatal({ err: error }, "Unable to start MyLife backend");

    process.exit(1);
  }
};

startServer();
