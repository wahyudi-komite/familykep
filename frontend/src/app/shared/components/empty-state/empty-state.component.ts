import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppIconComponent, AppIconName } from '../icon/app-icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterLink, AppIconComponent],
  template: `
    <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-xs">
      <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
        <app-icon [name]="icon()" sizeClass="h-6 w-6" />
      </div>
      <h3 class="text-base font-semibold text-slate-900">{{ title() }}</h3>
      <p class="mt-1 text-sm text-slate-600">{{ message() }}</p>
      @if (actionLabel() && actionRoute()) {
        <a
          [routerLink]="actionRoute()"
          class="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          {{ actionLabel() }}
        </a>
      }
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly icon = input<AppIconName>('calendar');
  readonly actionLabel = input<string | null>(null);
  readonly actionRoute = input<string | null>(null);
}
