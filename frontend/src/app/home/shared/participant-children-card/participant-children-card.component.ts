import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

const FALLBACK_PANITIA_WA = '6282298227670';

@Component({
  selector: 'app-participant-children-card',
  imports: [AppIconComponent],
  template: `
    <article class="rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5C636A]">
            DATA ANAK &amp; PORSI KELUARGA
          </span>
          @if (family(); as data) {
            <p class="mt-0.5 text-xs text-[#5C636A]">
              Total Keluarga: <strong class="text-[#14171A]">{{ data.portions.totalAdults + data.portions.totalChildren }} orang</strong>
              · Dewasa: <strong class="text-[#14171A]">{{ data.portions.totalAdults }}</strong>
              · Anak-anak (≤10 thn): <strong class="text-[#14171A]">{{ data.portions.totalChildren }}</strong>
            </p>
          }
        </div>
        <button
          type="button"
          class="font-mono-tabular text-xs font-semibold text-[#B3121D] hover:underline"
          (click)="state.setSection('qr')"
        >
          Buka QR Saya →
        </button>
      </div>

      @if (state.meFamilyLoading() && !family()) {
        <p class="mt-3 text-xs text-[#5C636A]">Memuat data anak...</p>
      } @else if (family(); as data) {
        @if (data.children.length === 0) {
          <p class="mt-3 rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-3.5 py-3 text-xs text-[#5C636A]">
            Belum ada data anak yang tercatat.
          </p>
        } @else {
          <ul class="mt-3 grid list-none gap-2 p-0 sm:grid-cols-2">
            @for (child of data.children; track child.id) {
              <li class="flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 py-2.5">
                <div class="min-w-0">
                  <p class="truncate text-xs font-bold text-[#14171A]">
                    {{ child.childOrder }}. {{ child.name }}
                  </p>
                  <p class="font-mono-tabular mt-0.5 text-[11px] text-[#5C636A]">
                    {{ child.ageRange }}
                  </p>
                </div>
                <span
                  class="font-mono-tabular shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                  [class]="
                    child.isAdultPortion
                      ? 'border-sky-300 bg-sky-100 text-sky-900'
                      : 'border-amber-300 bg-amber-100 text-amber-900'
                  "
                >
                  {{ child.isAdultPortion ? 'Dewasa' : 'Anak' }}
                </span>
              </li>
            }
          </ul>
        }

        <div class="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
          <p class="text-[11px] leading-snug text-[#5C636A]">
            Jika ada data yang tidak sesuai, silakan menghubungi panitia.
          </p>
          <a
            [href]="whatsappUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 text-[11px] font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
          >
            <app-icon name="phone-call" [size]="13" />
            <span>Hubungi Panitia</span>
          </a>
        </div>
      }
    </article>
  `,
})
export class ParticipantChildrenCardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly state = inject(HomeDashboardStateService);
  readonly family = computed(() => this.state.meFamily());
  readonly panitiaWa = signal<string>(FALLBACK_PANITIA_WA);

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
    const identity = user
      ? `${user.name} (NPK ${user.username})`
      : 'Peserta Family Visit';
    const text = `Halo Panitia Family Visit ADM, saya ${identity} ingin mengkonfirmasi/memperbaiki data keluarga atau anak yang belum sesuai.`;
    return `https://wa.me/${this.panitiaWa()}?text=${encodeURIComponent(text)}`;
  }
}
