import { nanoid } from "nanoid";
import type { Environment, FeatureFlag, Service, ServiceStatus } from "./types.js";

// --- Seed data -------------------------------------------------------------

const SERVICE_NAMES = ["Authentication", "Payments", "Notifications", "Search", "AI"];

function randomStatus(): ServiceStatus {
  const roll = Math.random();
  if (roll < 0.75) return "healthy";
  if (roll < 0.93) return "degraded";
  return "down";
}

function makeService(name: string): Service {
  const status = randomStatus();
  return {
    id: nanoid(8),
    name,
    status,
    latencyMs:
      status === "healthy"
        ? Math.round(20 + Math.random() * 60)
        : status === "degraded"
          ? Math.round(200 + Math.random() * 400)
          : Math.round(2000 + Math.random() * 1000),
    lastCheckedAt: new Date().toISOString(),
  };
}

const services: Service[] = SERVICE_NAMES.map(makeService);

function serviceIdByName(name: string): string | null {
  return services.find((s) => s.name === name)?.id ?? null;
}

let flags: FeatureFlag[] = [
  {
    id: nanoid(8),
    key: "new-checkout-flow",
    name: "New checkout flow",
    description: "Redesigned multi-step checkout with saved payment methods.",
    environment: "production",
    enabled: false,
    serviceId: serviceIdByName("Payments"),
    owner: "payments-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    updatedBy: "j.rivera",
  },
  {
    id: nanoid(8),
    key: "payment-retry-backoff",
    name: "Payment retry backoff",
    description: "Exponential backoff for failed payment provider calls.",
    environment: "production",
    enabled: true,
    serviceId: serviceIdByName("Payments"),
    owner: "payments-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
    updatedBy: "j.rivera",
  },
  {
    id: nanoid(8),
    key: "passwordless-login",
    name: "Passwordless login",
    description: "Magic-link based sign-in as an alternative to passwords.",
    environment: "staging",
    enabled: true,
    serviceId: serviceIdByName("Authentication"),
    owner: "identity-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updatedBy: "m.chen",
  },
  {
    id: nanoid(8),
    key: "semantic-search-v2",
    name: "Semantic search v2",
    description: "Embedding-based ranking for the main search bar.",
    environment: "development",
    enabled: true,
    serviceId: serviceIdByName("Search"),
    owner: "search-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    updatedBy: "a.osei",
  },
  {
    id: nanoid(8),
    key: "digest-email-batching",
    name: "Digest email batching",
    description: "Batches non-urgent notifications into an hourly digest.",
    environment: "production",
    enabled: false,
    serviceId: serviceIdByName("Notifications"),
    owner: "growth-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    updatedBy: "a.osei",
  },
  {
    id: nanoid(8),
    key: "ai-response-streaming",
    name: "AI response streaming",
    description: "Streams model output token-by-token instead of waiting for completion.",
    environment: "production",
    enabled: true,
    serviceId: serviceIdByName("AI"),
    owner: "ai-platform-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    updatedBy: "s.patel",
  },
  {
    id: nanoid(8),
    key: "maintenance-banner",
    name: "Maintenance banner",
    description: "Site-wide banner for scheduled maintenance windows.",
    environment: "production",
    enabled: false,
    serviceId: null,
    owner: "platform-team",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10).toISOString(),
    updatedBy: "s.patel",
  },
];

// --- Public store API --------------------------------------------------
// Kept as plain functions behind a narrow surface so a real DB (Postgres,
// SQLite) could implement the same shape later without touching routes.

export const store = {
  listServices(): Service[] {
    return services;
  },

  getService(id: string): Service | undefined {
    return services.find((s) => s.id === id);
  },

  listFlags(filter: { serviceId?: string; environment?: Environment } = {}): FeatureFlag[] {
    return flags.filter((f) => {
      if (filter.serviceId && f.serviceId !== filter.serviceId) return false;
      if (filter.environment && f.environment !== filter.environment) return false;
      return true;
    });
  },

  getFlag(id: string): FeatureFlag | undefined {
    return flags.find((f) => f.id === id);
  },

  findFlagByKeyAndEnv(key: string, environment: Environment): FeatureFlag | undefined {
    return flags.find((f) => f.key === key && f.environment === environment);
  },

  createFlag(input: Omit<FeatureFlag, "id" | "updatedAt">): FeatureFlag {
    const flag: FeatureFlag = {
      ...input,
      id: nanoid(8),
      updatedAt: new Date().toISOString(),
    };
    flags.push(flag);
    return flag;
  },

  updateFlag(
    id: string,
    patch: Partial<Pick<FeatureFlag, "enabled" | "description" | "name" | "environment" | "owner" | "updatedBy">>,
  ): FeatureFlag | undefined {
    const flag = flags.find((f) => f.id === id);
    if (!flag) return undefined;
    Object.assign(flag, patch, { updatedAt: new Date().toISOString() });
    return flag;
  },

  deleteFlag(id: string): boolean {
    const before = flags.length;
    flags = flags.filter((f) => f.id !== id);
    return flags.length < before;
  },

  /** Nudges service statuses so the dashboard feels alive rather than static. */
  refreshServiceStatuses(): void {
    for (const service of services) {
      // Small chance of drifting to a new status each tick.
      if (Math.random() < 0.15) {
        service.status = randomStatus();
      }
      service.latencyMs =
        service.status === "healthy"
          ? Math.round(20 + Math.random() * 60)
          : service.status === "degraded"
            ? Math.round(200 + Math.random() * 400)
            : Math.round(2000 + Math.random() * 1000);
      service.lastCheckedAt = new Date().toISOString();
    }
  },
};

