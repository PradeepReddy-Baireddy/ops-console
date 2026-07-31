import { Component, EventEmitter, Input, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import type { Environment, Service } from "../../models";
import type { NewFlagValues } from "../../services/console-store.service";

const KEY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

@Component({
  selector: "app-new-flag-form",
  standalone: true,
  imports: [FormsModule],
  template: `
    <form (ngSubmit)="handleSubmit()">
      <div class="form-grid">
        <div class="field">
          <label for="flag-key">Key</label>
          <input
            id="flag-key"
            class="text-input"
            placeholder="new-checkout-flow"
            [(ngModel)]="values.key"
            name="key"
            [attr.aria-invalid]="!!errors.key"
          />
          @if (errors.key) {
            <p class="field-error">{{ errors.key }}</p>
          }
        </div>
        <div class="field">
          <label for="flag-name">Name</label>
          <input id="flag-name" class="text-input" placeholder="New checkout flow" [(ngModel)]="values.name" name="name" [attr.aria-invalid]="!!errors.name" />
          @if (errors.name) {
            <p class="field-error">{{ errors.name }}</p>
          }
        </div>
        <div class="field">
          <label for="flag-service">Service</label>
          <select id="flag-service" class="select" [(ngModel)]="serviceIdValue" name="serviceId">
            <option [ngValue]="''">Unscoped (global)</option>
            @for (s of services; track s.id) {
              <option [ngValue]="s.id">{{ s.name }}</option>
            }
          </select>
        </div>
        <div class="field">
          <label for="flag-environment">Environment</label>
          <select id="flag-environment" class="select" [(ngModel)]="values.environment" name="environment">
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
        </div>
        <div class="field">
          <label for="flag-owner">Owner</label>
          <input id="flag-owner" class="text-input" placeholder="payments-team" [(ngModel)]="values.owner" name="owner" [attr.aria-invalid]="!!errors.owner" />
          @if (errors.owner) {
            <p class="field-error">{{ errors.owner }}</p>
          }
        </div>
      </div>
      <div class="form-grid full">
        <div class="field">
          <label for="flag-description">Description</label>
          <input id="flag-description" class="text-input" placeholder="What does this flag control?" [(ngModel)]="values.description" name="description" />
        </div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost" (click)="cancel.emit()" [disabled]="submitting">Cancel</button>
        <button type="submit" class="btn btn-primary" [disabled]="submitting">{{ submitting ? "Creating..." : "Create flag" }}</button>
      </div>
    </form>
  `,
})
export class NewFlagFormComponent {
  @Input({ required: true }) services: Service[] = [];
  @Input() submitting = false;
  @Output() cancel = new EventEmitter<void>();
  @Output() create = new EventEmitter<NewFlagValues>();

  values: NewFlagValues = {
    key: "",
    name: "",
    description: "",
    environment: "development" as Environment,
    serviceId: null,
    owner: "",
  };

  errors: Record<string, string> = {};

  get serviceIdValue(): string {
    return this.values.serviceId ?? "";
  }
  set serviceIdValue(v: string) {
    this.values.serviceId = v || null;
  }

  private validate(): boolean {
    const next: Record<string, string> = {};
    if (!KEY_PATTERN.test(this.values.key)) {
      next["key"] = "Use lowercase letters, numbers, and hyphens only (e.g. new-checkout-flow).";
    }
    if (!this.values.name.trim()) next["name"] = "Name is required.";
    if (!this.values.owner.trim()) next["owner"] = "Owner is required.";
    this.errors = next;
    return Object.keys(next).length === 0;
  }

  handleSubmit(): void {
    if (!this.validate()) return;
    this.create.emit(this.values);
  }
}