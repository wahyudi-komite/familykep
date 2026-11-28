import { Component, input } from '@angular/core';
import { AppIconComponent } from '../icon/app-icon.component';

@Component({
  selector: 'app-placeholder-notice',
  standalone: true,
  imports: [AppIconComponent],
  template: `
    <div
      role="note"
      class="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <app-icon name="info" sizeClass="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
      <div class="space-y-1">
        <p class="font-semibold">[Menunggu konfirmasi panitia] {{ title() }}</p>
        <p class="text-amber-900">{{ description() }}</p>
      </div>
    </div>
  `,
})
export class PlaceholderNoticeComponent {
  readonly title = input<string>('Informasi resmi belum tersedia');
  readonly description = input<string>(
    'Konten resmi ADM (peta rute pabrik, prosedur keselamatan, arah parkir, dan kontak darurat) akan ditampilkan setelah disetujui oleh panitia.',
  );
}
