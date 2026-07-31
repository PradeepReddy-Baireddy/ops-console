import type { NextFunction, Request, Response } from "express";
import { nanoid } from "nanoid";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

/**
 * Every request gets a request id, either propagated from an upstream caller
 * (via x-request-id) or freshly generated. This makes it possible to trace a
 * single request through logs, and to correlate a client-reported bug with
 * server-side logs.
 */
export function requestId(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header("x-request-id");
  req.requestId = incoming && incoming.length <= 128 ? incoming : nanoid(12);
  res.setHeader("x-request-id", req.requestId);
  next();
}
