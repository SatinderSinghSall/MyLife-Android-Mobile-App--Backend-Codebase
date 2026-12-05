import mongoose from "mongoose";

import app from "../src/app.js";
import { connectDatabase } from "../src/config/database.js";
import { logger } from "../src/config/logger.js";

// Reuse the database connection across warm serverless invocations.
let connectionPromise;

const ensureDatabaseConnection = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = connectDatabase().catch((error) => {
      connectionPromise = undefined;
      throw error;
    });
  }

  await connectionPromise;
};

// Vercel serverless entry point.
export default async function handler(req, res) {
  try {
    await ensureDatabaseConnection();

    return app(req, res);
  } catch (error) {
    logger.error({ err: error }, "Vercel API initialization failed");

    return res.status(503).json({
      success: false,
      message: "Service temporarily unavailable",
    });
  }
}
