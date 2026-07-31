import { Component, EventEmitter, Input, Output } from "@angular/core";
import type { Service } from "../../models";
import { SignalLightComponent } from "./signal-light.component";
import { SparklineComponent } from "./sparkline.component";

@Component({
  selector: "app-service-grid",
  standalone: true,
  imports: [SignalLightComponent, SparklineComponent],
  template: `
    <div class="service-grid">
      @for (service of services; track service.id) {
        <button
          class="service-card"
          [class.selected]="selectedServiceId === service.id"
          [attr.aria-pressed]="selectedServiceId === service.id"
          (click)="select.emit(service.id)"
        >
          <div class="service-card-top">
            <app-signal-light [status]="service.status" />
            <span class="service-name">{{ service.name }}</span>
          </div>
          <div class="service-meta">
            <span class="service-status-label">{{ service.status }}</span>
            <span>{{ service.latencyMs }}ms</span>
          </div>
          <div class="service-sparkline-row">
            <app-sparkline [values]="history[service.id]" [status]="service.status" />
            <span class="service-meta-small">{{ timeAgo(service.lastCheckedAt) }}</span>
          </div>
        </button>
      }
    </div>
  `,
})
export class ServiceGridComponent {
  @Input({ required: true }) services: Service[] = [];
  @Input({ required: true }) history: Record<string, number[]> = {};
  @Input() selectedServiceId: string | null = null;
  @Output() select = new EventEmitter<string>();

  timeAgo(iso: string): string {
    const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    return `${Math.round(seconds / 60)}m ago`;
  }
}
