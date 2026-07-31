import { HttpClient, HttpErrorResponse, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import type { ApiErrorShape, Environment, FeatureFlag, Service } from "../models";

const API_BASE_URL = "http://localhost:4000/api";

/** Pulls a human-readable message out of the API's { error: { message } } shape. */
export function extractErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as ApiErrorShape | null;
    if (body?.error?.message) return body.error.message;
  }
  return fallback;
}

@Injectable({ providedIn: "root" })
export class ApiService {
  constructor(private http: HttpClient) {}

  listServices(): Observable<{ services: Service[] }> {
    return this.http.get<{ services: Service[] }>(`${API_BASE_URL}/services`);
  }

  listFlags(filter?: { serviceId?: string; environment?: Environment }): Observable<{ flags: FeatureFlag[] }> {
    let params = new HttpParams();
    if (filter?.serviceId) params = params.set("service", filter.serviceId);
    if (filter?.environment) params = params.set("environment", filter.environment);
    return this.http.get<{ flags: FeatureFlag[] }>(`${API_BASE_URL}/flags`, { params });
  }

  createFlag(input: {
    key: string;
    name: string;
    description?: string;
    environment: Environment;
    enabled?: boolean;
    serviceId?: string | null;
    owner: string;
  }): Observable<{ flag: FeatureFlag }> {
    return this.http.post<{ flag: FeatureFlag }>(`${API_BASE_URL}/flags`, { ...input, updatedBy: "console-user" });
  }

  updateFlag(
    id: string,
    patch: Partial<Pick<FeatureFlag, "enabled" | "description" | "name" | "environment" | "owner">>,
  ): Observable<{ flag: FeatureFlag }> {
    return this.http.patch<{ flag: FeatureFlag }>(`${API_BASE_URL}/flags/${id}`, {
      ...patch,
      updatedBy: "console-user",
    });
  }

  deleteFlag(id: string): Observable<void> {
    return this.http.delete<void>(`${API_BASE_URL}/flags/${id}`);
  }
}