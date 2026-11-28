import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconName } from '../../shared/components/icon/app-icon.component';

@Component({
  selector: 'app-public-section-placeholder',
  standalone: true,
  imports: [EmptyStateComponent],
  template: `
    <section class="space-y-4">
      <h1 class="text-xl font-bold text-slate-900">{{ title }}</h1>
      <app-empty-state
        [title]="title + ' siap dikembangkan di tahap berikutnya'"
        [message]="description"
        [icon]="icon"
        actionLabel="Kembali ke Home"
        actionRoute="/"
      />
    </section>
  `,
})
export class PublicSectionPlaceholderComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly title =
    (this.route.snapshot.data['title'] as string | undefined) ?? 'Halaman';
  protected readonly description =
    (this.route.snapshot.data['description'] as string | undefined) ??
    'Modul ini akan terhubung ke backend pada tahap implementasi berikutnya.';
  protected readonly icon =
    (this.route.snapshot.data['icon'] as AppIconName | undefined) ?? 'compass';
}
