import type { NextFunction, Request, Response } from "express";

type LogFields = Record<string, unknown>;

/**
 * Minimal structured logger. In a real deployment this would be swapped for
 * pino/winston shipping to a log aggregator, but the *shape* of each line
 * (JSON, one event per line, consistent field names) is what matters for
 * making logs queryable - that's the part worth getting right early.
 */
function log(level: "info" | "warn" | "error", message: string, fields: LogFields = {}): void {
  const line = {
    level,
    message,
    time: new Date().toISOString(),
    ...fields,
  };
  const out = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  out(JSON.stringify(line));
}

export const logger = {
  info: (message: string, fields?: LogFields) => log("info", message, fields),
  warn: (message: string, fields?: LogFields) => log("warn", message, fields),
  error: (message: string, fields?: LogFields) => log("error", message, fields),
};

/** Logs one line per request with method, path, status, duration, and request id. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    logger.info("request completed", {
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });
  next();
}