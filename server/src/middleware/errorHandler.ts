import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { logger } from "../logger.js";

export class HttpError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export class NotFoundError extends HttpError {
  constructor(message = "not found") {
    super(404, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message: string) {
    super(409, message);
  }
}

/**
 * Every error path - validation, not-found, unexpected - funnels through here
 * so the client always gets the same JSON shape: { error: { message, details? } }.
 * Unexpected errors are logged with full detail server-side but never leak
 * internals (stack traces, raw error messages) to the client.
 */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        message: "validation failed",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
    });
    return;
  }

  if (err instanceof HttpError) {
    if (err.status >= 500) {
      logger.error(err.message, { requestId: req.requestId, stack: err.stack });
    }
    res.status(err.status).json({ error: { message: err.message, details: err.details } });
    return;
  }

  const message = err instanceof Error ? err.message : "unexpected error";
  const stack = err instanceof Error ? err.stack : undefined;
  logger.error("unhandled error", { requestId: req.requestId, message, stack });
  res.status(500).json({ error: { message: "internal server error" } });
}

/** Wraps an async route handler so rejected promises reach errorHandler. */
export function asyncHandler<T extends (req: Request, res: Response, next: NextFunction) => Promise<void>>(
  fn: T,
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}