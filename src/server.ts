import app from "./app";
import { logger } from "./utils/logger";
import { setupDatabase } from "./database/setup";
import dotenv from "dotenv";

dotenv.config();

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Run database setup before starting server
    await setupDatabase();

    const server = app.listen(PORT, () => {
      logger.info(`Server is running on port ${PORT}`);
    });

    // Graceful shutdown handler
    const shutdown = () => {
      logger.info("Shutdown signal received. Closing HTTP server...");
      server.close(() => {
        logger.info("HTTP server closed.");
        process.exit(0);
      });
    };

    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (error) {
    logger.error("Failed to start server due to initialization error:", error);
    process.exit(1);
  }
}

startServer();
