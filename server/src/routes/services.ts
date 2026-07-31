import { Router } from "express";
import { store } from "../store.js";

export const servicesRouter = Router();

servicesRouter.get("/", (_req, res) => {
  res.json({ services: store.listServices() });
});
