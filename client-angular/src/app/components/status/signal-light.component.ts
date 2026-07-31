import { Component, Input } from "@angular/core";
import type { ServiceStatus } from "../../models";

@Component({
  selector: "app-signal-light",
  standalone: true,
  template: `<span class="jewel {{ status }}" role="img" [attr.aria-label]="'Status: ' + label" [title]="label"></span>`,
})
export class SignalLightComponent {
  @Input({ required: true }) status!: ServiceStatus;

  get label(): string {
    return this.status === "healthy" ? "Healthy" : this.status === "degraded" ? "Degraded" : "Down";
  }
}
