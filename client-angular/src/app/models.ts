export type ServiceStatus = "healthy" | "degraded" | "down";

export interface Service {
  id: string;
  name: string;
  status: ServiceStatus;
  latencyMs: number;
  lastCheckedAt: string;
}

export type Environment = "development" | "staging" | "production";

export interface FeatureFlag {
  id: string;
  key: string;
  name: string;
  description: string;
  environment: Environment;
  enabled: boolean;
  serviceId: string | null;
  owner: string;
  updatedAt: string;
  updatedBy: string;
}

export interface ApiErrorShape {
  error: {
    message: string;
    details?: unknown;
  };
}
