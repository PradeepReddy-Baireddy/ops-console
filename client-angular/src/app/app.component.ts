import { Component, OnDestroy, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import type { Environment, FeatureFlag } from "./models";
import { ConsoleStore, type NewFlagValues } from "./services/console-store.service";
import { ServiceGridComponent } from "./components/status/service-grid.component";
import { ServiceGridSkeletonComponent, FlagListSkeletonComponent } from "./components/ui/skeletons.component";
import { IncidentBannerComponent } from "./components/status/incident-banner.component";
import { SegmentedControlComponent, type SegmentedOption } from "./components/ui/segmented-control.component";
import { FlagTableComponent } from "./components/flags/flag-table.component";
import { NewFlagFormComponent } from "./components/flags/new-flag-form.component";
import { FlagDrawerComponent, type FlagPatch } from "./components/flags/flag-drawer.component";
import { ToastComponent } from "./components/ui/toast.component";

const ENV_OPTIONS: SegmentedOption[] = [
  { value: "all", label: "All" },
  { value: "development", label: "Dev" },
  { value: "staging", label: "Staging" },
  { value: "production", label: "Prod" },
];

@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    FormsModule,
    ServiceGridComponent,
    ServiceGridSkeletonComponent,
    FlagListSkeletonComponent,
    IncidentBannerComponent,
    SegmentedControlComponent,
    FlagTableComponent,
    NewFlagFormComponent,
    FlagDrawerComponent,
    ToastComponent,
  ],
  template: `
    <div class="app">
      <header class="app-header">
        <div>
          <h1 class="app-title"><span class="bracket">//</span> Ops Console</h1>
          <p class="app-subtitle">Service health and the flags that affect it, in one place.</p>
        </div>
        @if (!store.loading()) {
          <div class="status-pulse" aria-label="Overall service status summary">
            <span class="status-pulse-item"><span class="jewel healthy"></span> {{ store.statusCounts().healthy }}</span>
            <span class="status-pulse-item"><span class="jewel degraded"></span> {{ store.statusCounts().degraded }}</span>
            <span class="status-pulse-item"><span class="jewel down"></span> {{ store.statusCounts().down }}</span>
          </div>
        }
      </header>

      @if (store.loadError()) {
        <p class="banner-error">{{ store.loadError() }}</p>
      }

      @if (!store.loading()) {
        <app-incident-banner
          [services]="store.services()"
          [flags]="store.flags()"
          (focusService)="store.serviceFilter.set($event)"
        />
      }

      <section class="module" aria-labelledby="services-heading">
        <div class="module-header">
          <h2 class="module-title" id="services-heading">Service Status</h2>
        </div>
        @if (store.loading()) {
          <app-service-grid-skeleton />
        } @else {
          <app-service-grid
            [services]="store.services()"
            [history]="store.latencyHistory()"
            [selectedServiceId]="selectedServiceId"
            (select)="onSelectService($event)"
          />
        }
      </section>

      <section class="module" aria-labelledby="flags-heading">
        <div class="module-header">
          <h2 class="module-title" id="flags-heading">Feature Flags</h2>
          @if (!store.showForm()) {
            <button class="btn btn-primary" (click)="store.showForm.set(true)">New flag</button>
          }
        </div>

        @if (store.showForm()) {
          <div class="form-panel-spacing">
            <app-new-flag-form
              [services]="store.services()"
              [submitting]="store.creating()"
              (cancel)="store.showForm.set(false)"
              (create)="onCreate($event)"
            />
          </div>
        }

        <div class="toolbar toolbar-spaced">
          <input
            class="text-input"
            placeholder="Search by name or key..."
            [ngModel]="store.search()"
            (ngModelChange)="store.search.set($event)"
            aria-label="Search flags"
          />
          <app-segmented-control
            [options]="envOptions"
            [value]="store.environmentFilter()"
            ariaLabel="Filter by environment"
            (valueChange)="store.environmentFilter.set($event === 'all' ? 'all' : asEnv($event))"
          />
          <select
            class="select"
            [ngModel]="store.serviceFilter()"
            (ngModelChange)="store.serviceFilter.set($event)"
            aria-label="Filter by service"
          >
            <option value="all">All services</option>
            @for (s of store.services(); track s.id) {
              <option [value]="s.id">{{ s.name }}</option>
            }
            <option value="unscoped">Unscoped</option>
          </select>
        </div>

        @if (store.loading()) {
          <app-flag-list-skeleton />
        } @else {
          <app-flag-table
            [flags]="store.filteredFlags()"
            [services]="store.services()"
            [pendingIds]="store.pendingIds()"
            [justChangedIds]="store.justChangedIds()"
            (toggle)="store.toggleFlag($event.flag, $event.next)"
            (open)="store.openFlagId.set($event.id)"
          />
        }
      </section>

      @if (store.toast(); as message) {
        <app-toast [message]="message" />
      }

      @if (store.openFlag(); as flag) {
        <app-flag-drawer
          [flag]="flag"
          [service]="store.openFlagService()"
          [saving]="store.drawerSaving()"
          [deleting]="store.drawerDeleting()"
          (close)="store.openFlagId.set(null)"
          (toggle)="store.toggleFlag(flag, $event)"
          (save)="onSaveFlag(flag, $event)"
          (delete)="onDeleteFlag(flag)"
        />
      }
    </div>
  `,
})
export class AppComponent implements OnInit, OnDestroy {
  readonly envOptions = ENV_OPTIONS;

  constructor(public store: ConsoleStore) {}

  ngOnInit(): void {
    this.store.init();
  }

  ngOnDestroy(): void {
    this.store.destroy();
  }

  get selectedServiceId(): string | null {
    const f = this.store.serviceFilter();
    return f === "all" || f === "unscoped" ? null : f;
  }

  onSelectService(id: string): void {
    this.store.serviceFilter.set(this.store.serviceFilter() === id ? "all" : id);
  }

  asEnv(value: string): Environment {
    return value as Environment;
  }

  onCreate(values: NewFlagValues): void {
    this.store.createFlag(values);
  }

  onSaveFlag(flag: FeatureFlag, patch: FlagPatch): void {
    this.store.saveFlag(flag, patch);
  }

  onDeleteFlag(flag: FeatureFlag): void {
    if (!confirm(`Remove "${flag.name}"? This can't be undone.`)) return;
    this.store.deleteFlag(flag);
  }
}