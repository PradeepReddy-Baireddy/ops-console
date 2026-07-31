import { Component, EventEmitter, Input, Output } from "@angular/core";
import type { FeatureFlag, Service } from "../../models";
import { SignalLightComponent } from "./signal-light.component";

@Component({
  selector: "app-incident-banner",
  standalone: true,
  imports: [SignalLightComponent],
  template: `
    @if (affected.length > 0) {
      <div class="incident-banner" role="status">
        <div class="incident-banner-icon" aria-hidden="true">⚠</div>
        <div class="incident-banner-body">
          @for (service of affected; track service.id) {
            <button class="incident-item" (click)="focusService.emit(service.id)">
              <app-signal-light [status]="service.status" />
              <span class="incident-item-name">{{ service.name }}</span>
              <span class="incident-item-status">{{ service.status }}</span>
              @if (scopedCount(service.id) > 0) {
                <span class="incident-item-count">· {{ scopedCount(service.id) }} flag{{ scopedCount(service.id) === 1 ? "" : "s" }} scoped here</span>
              }
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class IncidentBannerComponent {
  @Input({ required: true }) services: Service[] = [];
  @Input({ required: true }) flags: FeatureFlag[] = [];
  @Output() focusService = new EventEmitter<string>();

  get affected(): Service[] {
    return this.services.filter((s) => s.status !== "healthy");
  }

  scopedCount(serviceId: string): number {
    return this.flags.filter((f) => f.serviceId === serviceId).length;
  }
}
