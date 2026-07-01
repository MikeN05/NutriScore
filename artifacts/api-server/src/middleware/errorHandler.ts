import { type Request, type Response, type NextFunction } from "express";

interface ApiError {
  status?: number;
  message?: string;
}

/**
 * Global Express error-handling middleware.
 * Must be registered as the LAST middleware in app.ts (4-arg signature).
 */
export function errorHandler(
  err: ApiError & Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  const status = err.status ?? 500;
  const isDev = process.env["NODE_ENV"] !== "production";

  // Log the error with request context if pino-http is active
  const log = (req as Request & { log?: { error: (...args: unknown[]) => void } }).log;
  if (log) {
    log.error({ err, status }, err.message ?? "Internal server error");
  }

  res.status(status).json({
    error: status === 500 && !isDev ? "Internal server error" : (err.message ?? "Internal server error"),
    ...(isDev && status === 500 ? { stack: err.stack } : {}),
  });
}
