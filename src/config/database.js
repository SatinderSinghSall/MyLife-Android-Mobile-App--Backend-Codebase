import mongoose from "mongoose";
import { env } from "./environment.js";
import { logger } from "./logger.js";

export const connectDatabase = async () => {
  try {
    mongoose.set("strictQuery", true);

    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.fatal({ err: error }, "MongoDB connection failed");

    throw error;
  }
};
