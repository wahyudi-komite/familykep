import { Component, computed, input } from '@angular/core';
import { AppIconComponent, AppIconName } from '../icon/app-icon.component';

export type BadgeStatusKind =
  | 'Active'
  | 'Upcoming'
  | 'Ongoing'
  | 'Previous'
  | 'Archived'
  | 'Draft'
  | 'Published';

interface BadgeStyleConfig {
  label: string;
  icon: AppIconName;
  classes: string;
}

const BADGE_MAP: Record<BadgeStatusKind, BadgeStyleConfig> = {
  Active: {
    label: 'Active',
    icon: 'bolt',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  Upcoming: {
    label: 'Upcoming',
    icon: 'calendar',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  Ongoing: {
    label: 'Ongoing',
    icon: 'clock',
    classes: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  Previous: {
    label: 'Previous',
    icon: 'history',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  Archived: {
    label: 'Archived',
    icon: 'archive',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  Draft: {
    label: 'Draft',
    icon: 'pencil',
    classes: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  Published: {
    label: 'Published',
    icon: 'check-circle',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
};

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <span
      class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      [class]="config().classes"
    >
      <app-icon [name]="config().icon" sizeClass="h-3.5 w-3.5" />
      <span>{{ config().label }}</span>
    </span>
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<BadgeStatusKind>();
  protected readonly config = computed(() => BADGE_MAP[this.status()]);
}
