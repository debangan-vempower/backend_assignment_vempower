import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import path from "path";
import rootRouter from "./routes";
import { AppError } from "./utils/errors";
import { logger } from "./utils/logger";
import { ErrorMessages } from "./constants/errors";

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// Routes
app.use("/", rootRouter);

// Root health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

// Global Error Handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(`Error processing request ${req.method} ${req.url}:`, err);

  if (err instanceof AppError) {
    if (err.errorCode) {
      return res.status(err.statusCode).json({
        status: err.statusCode,
        message: err.errorCode,
        data: err.details,
      });
    }
    return res.status(err.statusCode).json({
      status: err.statusCode,
      message: "ERROR",
      data: {
        failure: {
          Message: err.message,
        },
      },
    });
  }

  // Handle generic errors
  return res.status(500).json({
    status: 500,
    message: "INTERNAL_SERVER_ERROR",
    data: {
      failure: {
        Message: err.message || ErrorMessages.INTERNAL_SERVER_ERROR,
      },
    },
  });
});

export default app;
