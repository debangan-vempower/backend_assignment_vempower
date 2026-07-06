/// <reference path="../types/dynalite.d.ts" />
import dynalite from "dynalite";
import { logger } from "../utils/logger";
import http from "http";

let server: http.Server | null = null;

/**
 * Start a local DynamoDB emulator using Dynalite.
 * If the port is already in use, it assumes another DynamoDB instance (e.g., Docker, AWS CLI Local) is running.
 */
export function startLocalDb(port: number = 8000): Promise<void> {
  return new Promise((resolve, reject) => {
    const tester = http.createServer();

    tester.once("error", (err: any) => {
      if (err.code === "EADDRINUSE") {
        logger.info(`Port ${port} is already in use. Assuming DynamoDB is already running.`);
        resolve();
      } else {
        logger.error(`Error checking port ${port}:`, err);
        reject(err);
      }
    });

    tester.once("listening", () => {
      tester.close(() => {
        // Port is free, start dynalite
        logger.info(`Starting Dynalite local database server on port ${port}...`);
        const dynaliteServer = dynalite({ createTableMs: 0 });

        server = dynaliteServer.listen(port, (err: any) => {
          if (err) {
            logger.error(`Failed to start Dynalite on port ${port}:`, err);
            reject(err);
          } else {
            logger.info(`Dynalite local database running on port ${port}.`);
            resolve();
          }
        });
      });
    });

    tester.listen(port);
  });
}

/**
 * Stop the local emulator.
 */
export function stopLocalDb(): Promise<void> {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => {
        logger.info("Dynalite local database stopped.");
        resolve();
      });
    } else {
      resolve();
    }
  });
}
