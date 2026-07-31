import { Router } from "express";
import { store } from "../store.js";
import { createFlagSchema, listFlagsQuerySchema, updateFlagSchema } from "../validation.js";
import { ConflictError, NotFoundError, asyncHandler } from "../middleware/errorHandler.js";
import { logger } from "../logger.js";
import type { Environment } from "../types.js";

export const flagsRouter = Router();

flagsRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = listFlagsQuerySchema.parse(req.query);
    const flags = store.listFlags({
      serviceId: query.service,
      environment: query.environment as Environment | undefined,
    });
    res.json({ flags });
  }),
);

flagsRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const input = createFlagSchema.parse(req.body);

    if (input.serviceId && !store.getService(input.serviceId)) {
      throw new NotFoundError(`no service with id "${input.serviceId}"`);
    }

    const existing = store.findFlagByKeyAndEnv(input.key, input.environment);
    if (existing) {
      throw new ConflictError(
        `a flag with key "${input.key}" already exists in ${input.environment}`,
      );
    }

    const flag = store.createFlag(input);
    logger.info("flag created", { requestId: req.requestId, flagId: flag.id, key: flag.key });
    res.status(201).json({ flag });
  }),
);

flagsRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const patch = updateFlagSchema.parse(req.body);
    const flag = store.updateFlag(req.params.id, patch);
    if (!flag) {
      throw new NotFoundError(`no flag with id "${req.params.id}"`);
    }
    logger.info("flag updated", {
      requestId: req.requestId,
      flagId: flag.id,
      key: flag.key,
      patch,
    });
    res.json({ flag });
  }),
);

flagsRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = store.deleteFlag(req.params.id);
    if (!deleted) {
      throw new NotFoundError(`no flag with id "${req.params.id}"`);
    }
    logger.info("flag deleted", { requestId: req.requestId, flagId: req.params.id });
    res.status(204).send();
  }),
);
