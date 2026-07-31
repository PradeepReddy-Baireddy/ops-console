import { Injectable, computed, signal } from "@angular/core";
import { finalize, forkJoin } from "rxjs";
import type { Environment, FeatureFlag, Service } from "../models";
import { ApiService, extractErrorMessage } from "./api.service";

const SERVICE_POLL_MS = 10_000;
const HISTORY_LENGTH = 16;
const FLASH_DURATION_MS = 900;
const TOAST_DURATION_MS = 2600;

export interface NewFlagValues {
  key: string;
  name: string;
  description: string;
  environment: Environment;
  serviceId: string | null;
  owner: string;
}

@Injectable({ providedIn: "root" })
export class ConsoleStore {
  readonly services = signal<Service[]>([]);
  readonly flags = signal<FeatureFlag[]>([]);
  readonly latencyHistory = signal<Record<string, number[]>>({});
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly environmentFilter = signal<Environment | "all">("all");
  readonly serviceFilter = signal<string>("all");
  readonly search = signal("");

  readonly showForm = signal(false);
  readonly creating = signal(false);
  readonly pendingIds = signal<Set<string>>(new Set());
  readonly justChangedIds = signal<Set<string>>(new Set());
  readonly toast = signal<string | null>(null);

  readonly openFlagId = signal<string | null>(null);
  readonly drawerSaving = signal(false);
  readonly drawerDeleting = signal(false);

  readonly openFlag = computed(() => {
    const id = this.openFlagId();
    return id ? (this.flags().find((f) => f.id === id) ?? null) : null;
  });

  readonly openFlagService = computed(() => {
    const flag = this.openFlag();
    return flag?.serviceId ? this.services().find((s) => s.id === flag.serviceId) : undefined;
  });

  readonly filteredFlags = computed(() => {
    const env = this.environmentFilter();
    const serviceFilter = this.serviceFilter();
    const query = this.search().trim().toLowerCase();
    return this.flags().filter((flag) => {
      if (env !== "all" && flag.environment !== env) return false;
      if (serviceFilter !== "all") {
        if (serviceFilter === "unscoped" ? flag.serviceId !== null : flag.serviceId !== serviceFilter) {
          return false;
        }
      }
      if (query && !flag.name.toLowerCase().includes(query) && !flag.key.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  });

  readonly statusCounts = computed(() => {
    const counts = { healthy: 0, degraded: 0, down: 0 };
    for (const s of this.services()) counts[s.status] += 1;
    return counts;
  });

  private pollHandle?: ReturnType<typeof setInterval>;
  private toastTimeout?: ReturnType<typeof setTimeout>;
  private flashTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(private api: ApiService) {}

  init(): void {
    this.loadAll();
    this.pollHandle = setInterval(() => this.pollServices(), SERVICE_POLL_MS);
  }

  destroy(): void {
    if (this.pollHandle) clearInterval(this.pollHandle);
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.flashTimeouts.forEach((t) => clearTimeout(t));
  }

  private recordHistory(list: Service[]): void {
    const next = { ...this.latencyHistory() };
    for (const s of list) {
      const existing = next[s.id] ?? [];
      next[s.id] = [...existing, s.latencyMs].slice(-HISTORY_LENGTH);
    }
    this.latencyHistory.set(next);
  }

  private showToast(message: string): void {
    this.toast.set(message);
    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => this.toast.set(null), TOAST_DURATION_MS);
  }

  private flashRow(id: string): void {
    this.justChangedIds.update((prev) => new Set(prev).add(id));
    const existing = this.flashTimeouts.get(id);
    if (existing) clearTimeout(existing);
    const timeout = setTimeout(() => {
      this.justChangedIds.update((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      this.flashTimeouts.delete(id);
    }, FLASH_DURATION_MS);
    this.flashTimeouts.set(id, timeout);
  }

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      services: this.api.listServices(),
      flags: this.api.listFlags(),
    })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ services, flags }) => {
          this.services.set(services.services);
          this.flags.set(flags.flags);
          this.recordHistory(services.services);
          this.loadError.set(null);
        },
        error: (err) => this.loadError.set(extractErrorMessage(err, "Couldn't reach the server.")),
      });
  }

  private pollServices(): void {
    this.api.listServices().subscribe({
      next: (res) => {
        this.services.set(res.services);
        this.recordHistory(res.services);
      },
      error: () => {
        // Silent: a failed background poll shouldn't interrupt the user.
      },
    });
  }

  toggleFlag(flag: FeatureFlag, next: boolean): void {
    this.pendingIds.update((prev) => new Set(prev).add(flag.id));
    this.api
      .updateFlag(flag.id, { enabled: next })
      .pipe(
        finalize(() =>
          this.pendingIds.update((prev) => {
            const s = new Set(prev);
            s.delete(flag.id);
            return s;
          }),
        ),
      )
      .subscribe({
        next: ({ flag: updated }) => {
          this.flags.update((list) => list.map((f) => (f.id === updated.id ? updated : f)));
          this.showToast(`${updated.name} ${updated.enabled ? "enabled" : "disabled"}.`);
          this.flashRow(updated.id);
        },
        error: (err) => this.showToast(extractErrorMessage(err, "Couldn't update the flag.")),
      });
  }

  saveFlag(flag: FeatureFlag, patch: Partial<Pick<FeatureFlag, "name" | "description" | "owner" | "environment">>): void {
    this.drawerSaving.set(true);
    this.api
      .updateFlag(flag.id, patch)
      .pipe(finalize(() => this.drawerSaving.set(false)))
      .subscribe({
        next: ({ flag: updated }) => {
          this.flags.update((list) => list.map((f) => (f.id === updated.id ? updated : f)));
          this.showToast(`${updated.name} updated.`);
          this.flashRow(updated.id);
        },
        error: (err) => this.showToast(extractErrorMessage(err, "Couldn't save changes.")),
      });
  }

  deleteFlag(flag: FeatureFlag): void {
    this.drawerDeleting.set(true);
    this.api
      .deleteFlag(flag.id)
      .pipe(finalize(() => this.drawerDeleting.set(false)))
      .subscribe({
        next: () => {
          this.flags.update((list) => list.filter((f) => f.id !== flag.id));
          this.openFlagId.set(null);
          this.showToast(`${flag.name} removed.`);
        },
        error: (err) => this.showToast(extractErrorMessage(err, "Couldn't remove the flag.")),
      });
  }

  createFlag(values: NewFlagValues): void {
    this.creating.set(true);
    this.api
      .createFlag(values)
      .pipe(finalize(() => this.creating.set(false)))
      .subscribe({
        next: ({ flag }) => {
          this.flags.update((list) => [...list, flag]);
          this.showForm.set(false);
          this.showToast(`${flag.name} created.`);
        },
        error: (err) => this.showToast(extractErrorMessage(err, "Couldn't create the flag.")),
      });
  }
}
