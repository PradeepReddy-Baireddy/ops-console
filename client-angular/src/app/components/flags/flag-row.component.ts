import { Component, EventEmitter, Input, Output } from "@angular/core";
import type { FeatureFlag } from "../../models";
import { ToggleSwitchComponent } from "../ui/toggle-switch.component";

const RECENT_WINDOW_MS = 5 * 60 * 1000;

@Component({
  selector: "app-flag-row",
  standalone: true,
  imports: [ToggleSwitchComponent],
  template: `
    <div
      class="flag-row"
      [class.flash]="justChanged"
      role="button"
      tabindex="0"
      [attr.aria-label]="'View details for ' + flag.name"
      (click)="open.emit()"
      (keydown.enter)="open.emit()"
      (keydown.space)="$event.preventDefault(); open.emit()"
    >
      <span (click)="$event.stopPropagation()">
        <app-toggle-switch
          [checked]="flag.enabled"
          [disabled]="pending"
          [label]="(flag.enabled ? 'Disable ' : 'Enable ') + flag.name"
          (changed)="toggle.emit($event)"
        />
      </span>
      <div class="flag-main">
        <div class="flag-name-row">
          <span class="flag-name">{{ flag.name }}</span>
          <span class="flag-key">{{ flag.key }}</span>
          @if (recentlyUpdated) {
            <span class="recent-dot" title="Updated in the last 5 minutes"></span>
          }
        </div>
        @if (flag.description) {
          <div class="flag-description">{{ flag.description }}</div>
        }
      </div>
      <span class="env-badge {{ flag.environment }}">{{ flag.environment }}</span>
      <span class="flag-owner">{{ flag.owner }}</span>
    </div>
  `,
})
export class FlagRowComponent {
  @Input({ required: true }) flag!: FeatureFlag;
  @Input() pending = false;
  @Input() justChanged = false;
  @Output() toggle = new EventEmitter<boolean>();
  @Output() open = new EventEmitter<void>();

  get recentlyUpdated(): boolean {
    return Date.now() - new Date(this.flag.updatedAt).getTime() < RECENT_WINDOW_MS;
  }
}
