import { Component } from "@angular/core";

@Component({
  selector: "app-service-grid-skeleton",
  standalone: true,
  template: `
    <div class="service-grid">
      @for (i of placeholders; track i) {
        <div class="service-card skeleton-card">
          <div class="skeleton-line skeleton-service-title"></div>
          <div class="skeleton-line skeleton-service-meta-wide"></div>
          <div class="skeleton-line skeleton-service-meta-short"></div>
        </div>
      }
    </div>
  `,
})
export class ServiceGridSkeletonComponent {
  placeholders = [0, 1, 2, 3, 4];
}

@Component({
  selector: "app-flag-list-skeleton",
  standalone: true,
  template: `
    @for (i of placeholders; track i) {
      <div class="flag-row skeleton-row">
        <div class="skeleton-toggle"></div>
        <div class="skeleton-flag-main">
          <div class="skeleton-line skeleton-flag-title"></div>
          <div class="skeleton-line skeleton-flag-description"></div>
        </div>
        <div class="skeleton-line skeleton-flag-badge"></div>
        <div class="skeleton-line skeleton-flag-owner"></div>
      </div>
    }
  `,
})
export class FlagListSkeletonComponent {
  placeholders = [0, 1, 2, 3];
}
