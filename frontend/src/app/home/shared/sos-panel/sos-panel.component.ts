import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../../environments/environment';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

const FALLBACK_PANITIA_WA = '6282298227670';

const SOS_TOPICS = [
  'Darurat Medis / P3K',
  'Anak / Keluarga Terpisah',
  'Kendala Kendaraan / Parkir',
  'Bantuan Umum Panitia',
] as const;

@Component({
  selector: 'app-sos-panel',
  imports: [FormsModule, AppIconComponent],
  template: `
    <section class="grid gap-4">
      <article class="rounded-3xl border-2 border-[#D91E2A]/25 bg-white p-5 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="font-mono-tabular inline-flex items-center gap-2 rounded-full border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D91E2A]">
            <span class="h-2 w-2 rounded-full bg-[#D91E2A]"></span>
            EMERGENCY CALL · SOS PANITIA
          </span>

          <span class="font-mono-tabular text-xs font-semibold text-[#5C636A]">
            WA: +{{ panitiaWa() }}
          </span>
        </div>

        <h2 class="mt-4 text-xl font-extrabold tracking-tight text-[#14171A] sm:text-2xl">
          Butuh Bantuan Darurat di Area Acara?
        </h2>
        <p class="mt-1.5 text-xs leading-relaxed text-[#5C636A] sm:text-sm">
          Pilih kondisi darurat atau kendala di bawah ini lalu tekan tombol WhatsApp untuk langsung terhubung ke posko panitia Family Visit ADM Engine Plant.
        </p>

        <!-- Quick Topic Selection -->
        <div class="mt-5">
          <span class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
            Jenis Bantuan
          </span>
          <div class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            @for (topic of topics; track topic) {
              <button
                type="button"
                class="flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-left text-xs font-bold transition-all active:scale-[0.98]"
                [class]="
                  selectedTopic() === topic
                    ? 'border-[#D91E2A] bg-[#D91E2A]/10 text-[#B3121D]'
                    : 'border-black/10 bg-[#F7F8F5] text-[#14171A] hover:border-black/25'
                "
                (click)="selectedTopic.set(topic)"
              >
                <span>{{ topic }}</span>
                @if (selectedTopic() === topic) {
                  <span class="h-2 w-2 rounded-full bg-[#D91E2A]"></span>
                }
              </button>
            }
          </div>
        </div>

        <!-- Optional Note -->
        <div class="mt-4">
          <label
            for="sos-note"
            class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Lokasi / Keterangan Tambahan (Opsional)
          </label>
          <textarea
            id="sos-note"
            rows="2"
            [(ngModel)]="note"
            placeholder="Contoh: Di area parkir timur / dekat posko registrasi..."
            class="mt-1.5 w-full rounded-xl border border-black/15 bg-[#F7F8F5] p-3 text-xs font-medium text-[#14171A] outline-none placeholder:text-[#5C636A] focus:border-[#D91E2A] focus:bg-white"
          ></textarea>
        </div>

        <!-- WhatsApp CTA -->
        <div class="mt-5">
          <a
            [href]="whatsappUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#16A34A] px-5 text-sm font-extrabold text-white shadow-md transition-all hover:brightness-95 active:scale-[0.98]"
          >
            <app-icon name="phone-call" [size]="18" />
            <span>Hubungi Panitia via WhatsApp</span>
          </a>
        </div>
      </article>
    </section>
  `,
})
export class SosPanelComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly state = inject(HomeDashboardStateService);

  readonly topics = SOS_TOPICS;
  readonly selectedTopic = signal<string>(SOS_TOPICS[0]);
  readonly panitiaWa = signal<string>(FALLBACK_PANITIA_WA);
  note = '';

  ngOnInit(): void {
    this.http
      .get<{ adminWa: string }>(
        `${environment.apiBaseUrl}/auth/forgot-password-config`,
      )
      .subscribe({
        next: (res) => {
          if (res?.adminWa) {
            this.panitiaWa.set(res.adminWa);
          }
        },
        error: () => {
          this.panitiaWa.set(FALLBACK_PANITIA_WA);
        },
      });
  }

  whatsappUrl(): string {
    const user = this.state.user();
    const batch = this.state.meBatch();
    const identity = user
      ? `${user.name} (NPK ${user.username}${batch ? ', ' + batch.code : ''})`
      : 'Peserta Family Visit';
    const extra = this.note.trim() ? `\nKeterangan: ${this.note.trim()}` : '';
    const text = `[SOS PANITIA] Halo Panitia Family Visit ADM, saya ${identity} membutuhkan bantuan segera: ${this.selectedTopic()}.${extra}`;
    return `https://wa.me/${this.panitiaWa()}?text=${encodeURIComponent(text)}`;
  }
}
