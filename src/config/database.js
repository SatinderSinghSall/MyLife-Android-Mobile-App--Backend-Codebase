import mongoose from "mongoose";
import dns from "node:dns/promises";

import { env } from "./environment.js";
import { logger } from "./logger.js";

export const connectDatabase = async () => {
  try {
    mongoose.set("strictQuery", true);

    // Use Google DNS for MongoDB Atlas in production.
    // Development continues using the system DNS configuration.
    if (env.NODE_ENV === "production") {
      dns.setServers(["8.8.8.8", "8.8.4.4"]);

      logger.info("Production DNS configured");
    }

    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.fatal({ err: error }, "MongoDB connection failed");

    throw error;
  }
};
