import { Component, EventEmitter, Input, Output } from "@angular/core";

export interface SegmentedOption {
  value: string;
  label: string;
}

@Component({
  selector: "app-segmented-control",
  standalone: true,
  template: `
    <div class="segmented" role="tablist" [attr.aria-label]="ariaLabel">
      @for (opt of options; track opt.value) {
        <button
          role="tab"
          type="button"
          class="segmented-option"
          [class.active]="value === opt.value"
          [attr.aria-selected]="value === opt.value"
          (click)="valueChange.emit(opt.value)"
        >
          {{ opt.label }}
        </button>
      }
    </div>
  `,
})
export class SegmentedControlComponent {
  @Input({ required: true }) options: SegmentedOption[] = [];
  @Input({ required: true }) value!: string;
  @Input({ required: true }) ariaLabel!: string;
  @Output() valueChange = new EventEmitter<string>();
}
