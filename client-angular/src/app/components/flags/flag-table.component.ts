import { Component, EventEmitter, Input, Output } from "@angular/core";
import type { FeatureFlag, Service } from "../../models";
import { FlagRowComponent } from "./flag-row.component";

interface Group {
  key: string;
  title: string;
  flags: FeatureFlag[];
}

@Component({
  selector: "app-flag-table",
  standalone: true,
  imports: [FlagRowComponent],
  template: `
    @if (flags.length === 0) {
      <p class="state-message">No flags match the current filters. Try clearing them, or create a new flag above.</p>
    } @else {
      @for (group of groups; track group.key) {
        <div class="flag-group">
          <div class="flag-group-title">
            <span>{{ group.title }}</span>
            <span class="flag-group-count">{{ group.flags.length }} flag{{ group.flags.length === 1 ? "" : "s" }} · {{ enabledCount(group) }} on</span>
          </div>
          @for (flag of group.flags; track flag.id) {
            <app-flag-row
              [flag]="flag"
              [pending]="pendingIds.has(flag.id)"
              [justChanged]="justChangedIds.has(flag.id)"
              (toggle)="toggle.emit({ flag, next: $event })"
              (open)="open.emit(flag)"
            />
          }
        </div>
      }
    }
  `,
})
export class FlagTableComponent {
  @Input({ required: true }) flags: FeatureFlag[] = [];
  @Input({ required: true }) services: Service[] = [];
  @Input({ required: true }) pendingIds: Set<string> = new Set();
  @Input({ required: true }) justChangedIds: Set<string> = new Set();
  @Output() toggle = new EventEmitter<{ flag: FeatureFlag; next: boolean }>();
  @Output() open = new EventEmitter<FeatureFlag>();

  get groups(): Group[] {
    const serviceById = new Map(this.services.map((s) => [s.id, s]));
    const groups = new Map<string, Group>();

    for (const flag of this.flags) {
      const service = flag.serviceId ? serviceById.get(flag.serviceId) : undefined;
      const key = service?.id ?? "unscoped";
      const title = service?.name ?? "Unscoped";
      if (!groups.has(key)) groups.set(key, { key, title, flags: [] });
      groups.get(key)!.flags.push(flag);
    }

    const ordered = this.services.map((s) => groups.get(s.id)).filter((g): g is Group => Boolean(g));
    const unscoped = groups.get("unscoped");
    return unscoped ? [...ordered, unscoped] : ordered;
  }

  enabledCount(group: Group): number {
    return group.flags.filter((f) => f.enabled).length;
  }
}
