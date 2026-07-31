import { Component, EventEmitter, HostListener, Input, OnChanges, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import type { Environment, FeatureFlag, Service } from "../../models";
import { ToggleSwitchComponent } from "../ui/toggle-switch.component";

export interface FlagPatch {
  name: string;
  description: string;
  owner: string;
  environment: Environment;
}

@Component({
  selector: "app-flag-drawer",
  standalone: true,
  imports: [FormsModule, ToggleSwitchComponent],
  template: `
    <div class="drawer-overlay" (click)="close.emit()"></div>
    <aside class="drawer" role="dialog" aria-modal="true" [attr.aria-label]="'Details for ' + flag.name">
      <div class="drawer-header">
        <div>
          <div class="flag-key drawer-key">{{ flag.key }}</div>
          <h3 class="drawer-title">{{ flag.name }}</h3>
        </div>
        <button class="btn-icon" (click)="close.emit()" aria-label="Close details">✕</button>
      </div>

      <div class="drawer-toggle-row">
        <app-toggle-switch
          [checked]="flag.enabled"
          [label]="(flag.enabled ? 'Disable ' : 'Enable ') + flag.name"
          (changed)="toggle.emit($event)"
        />
        <span>{{ flag.enabled ? "Enabled" : "Disabled" }}</span>
      </div>

      <div class="drawer-field">
        <label for="drawer-name">Name</label>
        <input id="drawer-name" class="text-input" [(ngModel)]="name" name="name" />
      </div>

      <div class="drawer-field">
        <label for="drawer-description">Description</label>
        <textarea id="drawer-description" class="text-input" rows="3" [(ngModel)]="description" name="description"></textarea>
      </div>

      <div class="drawer-field-grid">
        <div class="drawer-field">
          <label for="drawer-owner">Owner</label>
          <input id="drawer-owner" class="text-input" [(ngModel)]="owner" name="owner" />
        </div>
        <div class="drawer-field">
          <label for="drawer-env">Environment</label>
          <select id="drawer-env" class="select" [(ngModel)]="environment" name="environment">
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
        </div>
      </div>

      <div class="drawer-meta">
        <span>Service</span>
        <span>{{ service?.name ?? "Unscoped" }}</span>
      </div>
      <div class="drawer-meta">
        <span>Last updated</span>
        <span>{{ formatTimestamp(flag.updatedAt) }} by {{ flag.updatedBy }}</span>
      </div>

      <div class="drawer-actions">
        <button class="btn-danger-text" (click)="delete.emit()" [disabled]="deleting">
          {{ deleting ? "Removing..." : "Remove flag" }}
        </button>
        <button class="btn btn-primary" (click)="handleSave()" [disabled]="!dirty || saving">
          {{ saving ? "Saving..." : "Save changes" }}
        </button>
      </div>
    </aside>
  `,
})
export class FlagDrawerComponent implements OnChanges {
  @Input({ required: true }) flag!: FeatureFlag;
  @Input() service: Service | undefined;
  @Input() saving = false;
  @Input() deleting = false;
  @Output() close = new EventEmitter<void>();
  @Output() toggle = new EventEmitter<boolean>();
  @Output() save = new EventEmitter<FlagPatch>();
  @Output() delete = new EventEmitter<void>();

  name = "";
  description = "";
  owner = "";
  environment: Environment = "development";

  ngOnChanges(): void {
    this.name = this.flag.name;
    this.description = this.flag.description;
    this.owner = this.flag.owner;
    this.environment = this.flag.environment;
  }

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.close.emit();
  }

  get dirty(): boolean {
    return (
      this.name !== this.flag.name ||
      this.description !== this.flag.description ||
      this.owner !== this.flag.owner ||
      this.environment !== this.flag.environment
    );
  }

  handleSave(): void {
    this.save.emit({
      name: this.name,
      description: this.description,
      owner: this.owner,
      environment: this.environment,
    });
  }

  formatTimestamp(iso: string): string {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }
}