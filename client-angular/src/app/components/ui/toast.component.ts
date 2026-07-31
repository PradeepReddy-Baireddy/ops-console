import { Component, Input } from "@angular/core";

@Component({
  selector: "app-toast",
  standalone: true,
  template: `<div class="toast" role="status" aria-live="polite">{{ message }}</div>`,
})
export class ToastComponent {
  @Input({ required: true }) message!: string;
}
