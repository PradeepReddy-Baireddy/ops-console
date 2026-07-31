export type ServiceStatus = "healthy" | "degraded" | "down";

export interface Service {
  id: string;
  name: string;
  status: ServiceStatus;
  latencyMs: number;
  lastCheckedAt: string; // ISO timestamp
}

export type Environment = "development" | "staging" | "production";

export interface FeatureFlag {
  id: string;
  key: string; // machine-readable, e.g. "new-checkout-flow"
  name: string; // human-readable, e.g. "New checkout flow"
  description: string;
  environment: Environment;
  enabled: boolean;
  serviceId: string | null; // null = unscoped / global flag
  owner: string;
  updatedAt: string; // ISO timestamp
  updatedBy: string; // placeholder for an identity system
}

export interface ApiError {
  error: {
    message: string;
    details?: unknown;
  };
}
