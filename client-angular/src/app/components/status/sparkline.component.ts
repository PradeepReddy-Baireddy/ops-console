import { Component, Input } from "@angular/core";
import type { ServiceStatus } from "../../models";

const COLOR: Record<ServiceStatus, string> = {
  healthy: "var(--healthy)",
  degraded: "var(--degraded)",
  down: "var(--down)",
};

@Component({
  selector: "app-sparkline",
  standalone: true,
  template: `
    <svg [attr.width]="width" [attr.height]="height" [attr.viewBox]="'0 0 ' + width + ' ' + height" aria-hidden="true" class="sparkline">
      @if (points.length < 2) {
        <line [attr.x1]="0" [attr.y1]="height / 2" [attr.x2]="width" [attr.y2]="height / 2" stroke="var(--panel-line)" stroke-width="1" />
      } @else {
        <path [attr.d]="path" fill="none" [attr.stroke]="color" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle [attr.cx]="lastPoint[0]" [attr.cy]="lastPoint[1]" r="2" [attr.fill]="color" />
      }
    </svg>
  `,
})
export class SparklineComponent {
  @Input({ required: true }) values: number[] = [];
  @Input({ required: true }) status!: ServiceStatus;
  @Input() width = 72;
  @Input() height = 22;

  get color(): string {
    return COLOR[this.status];
  }

  get points(): [number, number][] {
    if (this.values.length < 2) return [];
    const max = Math.max(...this.values, 1);
    const min = Math.min(...this.values, 0);
    const range = Math.max(max - min, 1);
    const step = this.width / (this.values.length - 1);
    return this.values.map((v, i) => {
      const x = i * step;
      const y = this.height - ((v - min) / range) * (this.height - 4) - 2;
      return [x, y] as [number, number];
    });
  }

  get path(): string {
    return this.points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  }

  get lastPoint(): [number, number] {
    return this.points[this.points.length - 1] ?? [0, 0];
  }
}
