import { Component, EventEmitter, Input, Output } from "@angular/core";

@Component({
  selector: "app-toggle-switch",
  standalone: true,
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked"
      [attr.aria-label]="label"
      class="toggle"
      [class.on]="checked"
      [disabled]="disabled"
      (click)="changed.emit(!checked)"
    >
      <span class="toggle-knob"></span>
    </button>
  `,
})
export class ToggleSwitchComponent {
  @Input({ required: true }) checked = false;
  @Input() disabled = false;
  @Input({ required: true }) label!: string;
  @Output() changed = new EventEmitter<boolean>();
}
