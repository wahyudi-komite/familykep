import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { BatchReportRow } from '../../../core/models/attendance.models';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-batch-reporting-panel',
  imports: [DatePipe, AppIconComponent],
  template: `
    <section class="grid min-w-0 gap-4">
      <!-- Header & Batch Selector -->
      <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold tracking-tight text-[#14171A]">
              Reporting Per Batch
            </h2>
            <p class="text-xs text-[#5C636A]">
              Pilih batch untuk melihat grafik kehadiran, estimasi porsi, realisasi snack, dan makan siang.
            </p>
          </div>

          <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <select
              aria-label="Pilih batch reporting"
              [value]="selectedBatch()?.batchId ?? ''"
              (change)="onBatchChange($any($event.target).value)"
              class="h-9 min-w-[190px] flex-1 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white sm:flex-none"
            >
              @for (b of batches(); track b.batchId) {
                <option [value]="b.batchId" [selected]="b.batchId === selectedBatch()?.batchId">
                  {{ b.code }} · {{ b.name }} ({{ b.status }})
                </option>
              }
            </select>

            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] hover:border-black/25"
              [disabled]="state.batchReportLoading()"
              (click)="state.loadBatchReport()"
            >
              <app-icon name="refresh" [size]="14" />
              <span>{{ state.batchReportLoading() ? 'Memuat...' : 'Refresh' }}</span>
            </button>

            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#14171A] px-3.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              [disabled]="!selectedBatch()"
              (click)="exportCsv()"
            >
              <app-icon name="file-text" [size]="14" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        @if (state.batchReportError()) {
          <p
            class="mt-4 rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
            role="alert"
          >
            {{ state.batchReportError() }}
          </p>
        }
      </article>

      @if (state.batchReportLoading() && !state.batchReport()) {
        <div class="rounded-2xl border border-black/10 bg-white p-8 text-center text-xs text-[#5C636A]">
          Memuat laporan batch...
        </div>
      } @else if (selectedBatch(); as batch) {
        <!-- Selected Batch Info Banner -->
        <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#5C636A]">
                {{ batch.code }} · {{ batch.visitDate | date: 'dd MMM yyyy' }}
              </span>
              <h3 class="mt-0.5 text-base font-extrabold tracking-tight text-[#14171A]">
                {{ batch.name }}
              </h3>
              <p class="text-xs text-[#5C636A]">
                {{ batch.startTime }} – {{ batch.endTime }} WIB · {{ batch.location }}
              </p>
            </div>
            <span
              class="font-mono-tabular rounded-full px-3 py-1 text-[11px] font-bold uppercase"
              [class]="statusBadgeClass(batch.status)"
            >
              {{ batch.status }}
            </span>
          </div>
        </article>

        <!-- Per-Batch KPI Cards -->
        <div class="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article class="rounded-2xl border border-black/10 bg-white p-4">
            <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
              Peserta Hadir / Total Batch
            </span>
            <p class="font-mono-tabular mt-1.5 text-3xl font-extrabold text-[#14171A]">
              {{ batch.registrasiCount }}
              <span class="text-sm font-semibold text-[#5C636A]">/ {{ batch.registeredUsersCount }}</span>
            </p>
            <p class="mt-1 text-[11px] text-[#5C636A]">
              Estimasi porsi: <strong>{{ batch.expectedAdults }}</strong> Dewasa ·
              <strong>{{ batch.expectedChildren }}</strong> Anak
            </p>
          </article>

          <article class="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-sky-900">
                Sudah Registrasi &amp; Snack
              </span>
              <span class="font-mono-tabular rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-sky-900">
                {{ batch.registrasiRate }}%
              </span>
            </div>
            <p class="font-mono-tabular mt-1.5 text-3xl font-extrabold text-sky-950">
              {{ batch.registrasiCount }}
            </p>
            <p class="mt-1.5 text-[11px] text-sky-900">
              Snack: <strong>{{ batch.registrasiAdults }}</strong> Dewasa ·
              <strong>{{ batch.registrasiChildren }}</strong> Anak
            </p>
          </article>

          <article class="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-amber-900">
              Belum Registrasi
            </span>
            <p class="font-mono-tabular mt-1.5 text-3xl font-extrabold text-amber-950">
              {{ batch.unregisteredCount }}
            </p>
            <p class="mt-1 text-[11px] text-amber-900">
              Peserta batch ini yang belum scan registrasi.
            </p>
          </article>

          <article class="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                Klaim Makan Siang
              </span>
              <span class="font-mono-tabular rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                {{ batch.lunchRate }}%
              </span>
            </div>
            <p class="font-mono-tabular mt-1.5 text-3xl font-extrabold text-emerald-950">
              {{ batch.lunchCount }}
            </p>
            <p class="mt-1.5 text-[11px] text-emerald-900">
              Lunch: <strong>{{ batch.lunchAdults }}</strong> Dewasa ·
              <strong>{{ batch.lunchChildren }}</strong> Anak
            </p>
          </article>
        </div>

        <!-- Charts Grid -->
        <div class="grid min-w-0 gap-4 lg:grid-cols-12">
          <!-- Donut Charts: Attendance Rate (5 cols) -->
          <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5 lg:col-span-5">
            <h3 class="text-sm font-bold tracking-tight text-[#14171A]">
              Grafik Persentase Kehadiran
            </h3>
            <p class="mt-0.5 text-xs text-[#5C636A]">
              Proporsi peserta hadir registrasi &amp; klaim makan siang dari {{ batch.registeredUsersCount }} peserta.
            </p>

            <div class="mt-5 grid grid-cols-2 gap-4">
              <!-- Donut 1: Registrasi -->
              <div class="flex flex-col items-center rounded-2xl border border-black/10 bg-[#F7F8F5] p-4 text-center">
                <div class="relative h-28 w-28">
                  <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#E2E8F0"
                      stroke-width="14"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#0284C7"
                      stroke-width="14"
                      stroke-linecap="round"
                      [attr.stroke-dasharray]="donutCircumference"
                      [attr.stroke-dashoffset]="donutOffset(batch.registrasiRate)"
                      class="transition-all duration-500"
                    />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class="font-mono-tabular text-xl font-extrabold text-[#14171A]">
                      {{ batch.registrasiRate }}%
                    </span>
                  </div>
                </div>
                <p class="mt-2 text-xs font-bold text-[#14171A]">Registrasi</p>
                <p class="font-mono-tabular text-[11px] text-[#5C636A]">
                  {{ batch.registrasiCount }} / {{ batch.registeredUsersCount }} peserta
                </p>
              </div>

              <!-- Donut 2: Makan Siang -->
              <div class="flex flex-col items-center rounded-2xl border border-black/10 bg-[#F7F8F5] p-4 text-center">
                <div class="relative h-28 w-28">
                  <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#E2E8F0"
                      stroke-width="14"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#059669"
                      stroke-width="14"
                      stroke-linecap="round"
                      [attr.stroke-dasharray]="donutCircumference"
                      [attr.stroke-dashoffset]="donutOffset(batch.lunchRate)"
                      class="transition-all duration-500"
                    />
                  </svg>
                  <div class="absolute inset-0 flex flex-col items-center justify-center">
                    <span class="font-mono-tabular text-xl font-extrabold text-[#14171A]">
                      {{ batch.lunchRate }}%
                    </span>
                  </div>
                </div>
                <p class="mt-2 text-xs font-bold text-[#14171A]">Makan Siang</p>
                <p class="font-mono-tabular text-[11px] text-[#5C636A]">
                  {{ batch.lunchCount }} / {{ batch.registeredUsersCount }} peserta
                </p>
              </div>
            </div>

            <!-- Horizontal Split Bar: Sudah vs Belum Registrasi -->
            <div class="mt-4 rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <div class="flex items-center justify-between text-[11px] font-semibold">
                <span class="text-sky-900">Hadir: {{ batch.registrasiCount }}</span>
                <span class="text-amber-800">Belum: {{ batch.unregisteredCount }}</span>
              </div>
              <div class="mt-2 flex h-3 w-full overflow-hidden rounded-full bg-amber-200">
                <div
                  class="h-full bg-sky-600 transition-all duration-500"
                  [style.width.%]="batch.registrasiRate"
                ></div>
              </div>
            </div>
          </article>

          <!-- Grouped Bar Chart: Estimasi vs Realisasi Porsi (7 cols) -->
          <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5 lg:col-span-7">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-sm font-bold tracking-tight text-[#14171A]">
                  Grafik Porsi Dewasa &amp; Anak ({{ batch.code }})
                </h3>
                <p class="mt-0.5 text-xs text-[#5C636A]">
                  Perbandingan jumlah porsi Estimasi, Realisasi Snack, dan Realisasi Makan Siang.
                </p>
              </div>

              <div class="flex items-center gap-3 text-[11px] font-semibold">
                <span class="inline-flex items-center gap-1.5 text-[#14171A]">
                  <span class="h-2.5 w-2.5 rounded-xs bg-[#0284C7]"></span>
                  Dewasa
                </span>
                <span class="inline-flex items-center gap-1.5 text-[#14171A]">
                  <span class="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]"></span>
                  Anak-anak
                </span>
              </div>
            </div>

            <div class="mt-4 w-full">
              <svg viewBox="0 0 520 250" class="h-auto w-full" role="img" aria-label="Grafik perbandingan porsi dewasa dan anak">
                <!-- Horizontal Grid Lines -->
                @for (tick of chartTicks(); track tick.y) {
                  <line
                    x1="44"
                    [attr.y1]="tick.y"
                    x2="500"
                    [attr.y2]="tick.y"
                    stroke="#E5E7EB"
                    stroke-dasharray="3 3"
                  />
                  <text
                    x="36"
                    [attr.y]="tick.y + 4"
                    text-anchor="end"
                    fill="#5C636A"
                    font-size="10"
                    font-family="monospace"
                  >
                    {{ tick.value }}
                  </text>
                }

                <!-- Baseline -->
                <line x1="44" y1="205" x2="500" y2="205" stroke="#CBD5E1" stroke-width="1.5" />

                <!-- Grouped Bars -->
                @for (group of portionBarGroups(); track group.label) {
                  <!-- Adult Bar -->
                  <rect
                    [attr.x]="group.adultX"
                    [attr.y]="group.adultY"
                    width="38"
                    [attr.height]="group.adultH"
                    rx="6"
                    fill="#0284C7"
                  />
                  <text
                    [attr.x]="group.adultX + 19"
                    [attr.y]="group.adultY - 6"
                    text-anchor="middle"
                    fill="#0C4A6E"
                    font-size="11"
                    font-weight="700"
                    font-family="monospace"
                  >
                    {{ group.adults }}
                  </text>

                  <!-- Child Bar -->
                  <rect
                    [attr.x]="group.childX"
                    [attr.y]="group.childY"
                    width="38"
                    [attr.height]="group.childH"
                    rx="6"
                    fill="#F59E0B"
                  />
                  <text
                    [attr.x]="group.childX + 19"
                    [attr.y]="group.childY - 6"
                    text-anchor="middle"
                    fill="#78350F"
                    font-size="11"
                    font-weight="700"
                    font-family="monospace"
                  >
                    {{ group.children }}
                  </text>

                  <!-- Category Label -->
                  <text
                    [attr.x]="group.centerX"
                    y="226"
                    text-anchor="middle"
                    fill="#14171A"
                    font-size="11"
                    font-weight="700"
                  >
                    {{ group.label }}
                  </text>
                }
              </svg>
            </div>
          </article>
        </div>

        <!-- Unregistered Participants List -->
        <article class="min-w-0 rounded-2xl border border-amber-200 bg-white p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-bold tracking-tight text-[#14171A]">
                Peserta Belum Registrasi
              </h3>
              <p class="mt-0.5 text-xs text-[#5C636A]">
                Daftar peserta {{ batch.code }} yang belum melakukan scan registrasi.
              </p>
            </div>
            <span class="font-mono-tabular rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
              {{ unregisteredParticipants().length }} peserta
            </span>
          </div>

          @if (unregisteredParticipants().length > 0) {
            <ul class="mt-3 grid max-h-64 list-none gap-1.5 overflow-y-auto p-0 pr-1 sm:grid-cols-2 xl:grid-cols-3">
              @for (p of unregisteredParticipants(); track p.id) {
                <li class="flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 py-2 text-xs">
                  <div class="min-w-0">
                    <p class="font-mono-tabular text-[10px] font-bold text-[#5C636A]">
                      NPK {{ p.username }}
                    </p>
                    <p class="truncate font-semibold text-[#14171A]" [title]="p.name">
                      {{ p.name }}
                    </p>
                  </div>
                  @if (p.wa) {
                    <a
                      [href]="waLink(p.wa)"
                      target="_blank"
                      rel="noopener noreferrer"
                      [title]="'Chat WhatsApp ' + p.name"
                      aria-label="Chat WhatsApp {{ p.name }}"
                      class="font-mono-tabular inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-600/20 bg-emerald-50 px-2 text-[10px] font-bold text-emerald-800 transition-colors hover:bg-emerald-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      <app-icon name="phone-call" [size]="12" />
                      {{ p.wa }}
                    </a>
                  }
                </li>
              }
            </ul>
          } @else {
            <p class="mt-3 rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-5 text-center text-xs text-[#5C636A]">
              Seluruh peserta batch ini sudah melakukan registrasi.
            </p>
          }
        </article>
      } @else {
        <div class="rounded-2xl border border-dashed border-black/15 bg-white p-8 text-center text-xs text-[#5C636A]">
          Belum ada data batch untuk dilaporkan.
        </div>
      }
    </section>
  `,
})
export class BatchReportingPanelComponent implements OnInit {
  readonly state = inject(HomeDashboardStateService);
  readonly selectedBatchId = signal<number | null>(null);
  readonly donutCircumference = 2 * Math.PI * 46;

  readonly batches = computed<BatchReportRow[]>(
    () => this.state.batchReport()?.batches ?? [],
  );

  readonly selectedBatch = computed<BatchReportRow | null>(() => {
    const list = this.batches();
    if (!list.length) return null;
    const id = this.selectedBatchId();
    if (id !== null) {
      const found = list.find((b) => b.batchId === id);
      if (found) return found;
    }
    return list.find((b) => b.status === 'open') ?? list[0];
  });

  readonly unregisteredParticipants = computed(
    () => this.selectedBatch()?.unregisteredParticipants ?? [],
  );

  readonly chartMax = computed(() => {
    const b = this.selectedBatch();
    if (!b) return 10;
    const rawMax = Math.max(
      b.expectedAdults,
      b.expectedChildren,
      b.registrasiAdults,
      b.registrasiChildren,
      b.lunchAdults,
      b.lunchChildren,
      1,
    );
    return Math.ceil(rawMax / 10) * 10;
  });

  readonly chartTicks = computed(() => {
    const max = this.chartMax();
    const baseline = 205;
    const height = 165;
    return [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: Math.round(max * ratio),
      y: Math.round(baseline - height * ratio),
    }));
  });

  readonly portionBarGroups = computed(() => {
    const b = this.selectedBatch();
    if (!b) return [];
    const max = this.chartMax();
    const baseline = 205;
    const maxHeight = 165;
    const scale = (val: number) => Math.max(val > 0 ? 4 : 0, Math.round((val / max) * maxHeight));

    const defs = [
      { label: 'Estimasi', adults: b.expectedAdults, children: b.expectedChildren, centerX: 120 },
      { label: 'Snack (Reg.)', adults: b.registrasiAdults, children: b.registrasiChildren, centerX: 272 },
      { label: 'Makan Siang', adults: b.lunchAdults, children: b.lunchChildren, centerX: 424 },
    ];

    return defs.map((d) => {
      const adultH = scale(d.adults);
      const childH = scale(d.children);
      return {
        ...d,
        adultX: d.centerX - 42,
        adultY: baseline - adultH,
        adultH,
        childX: d.centerX + 4,
        childY: baseline - childH,
        childH,
      };
    });
  });

  constructor() {
    effect(() => {
      const list = this.batches();
      if (!list.length) return;
      const currentId = this.selectedBatchId();
      if (currentId !== null && list.some((b) => b.batchId === currentId)) {
        return;
      }
      const preferred = list.find((b) => b.status === 'open') ?? list[0];
      this.selectedBatchId.set(preferred.batchId);
    });
  }

  ngOnInit(): void {
    this.state.loadBatchReport();
  }

  donutOffset(percent: number): number {
    const clamped = Math.max(0, Math.min(100, percent));
    return this.donutCircumference * (1 - clamped / 100);
  }

  onBatchChange(raw: string): void {
    const parsed = Number(raw);
    this.selectedBatchId.set(Number.isFinite(parsed) && parsed > 0 ? parsed : null);
  }

  statusBadgeClass(status: BatchReportRow['status']): string {
    if (status === 'open') return 'bg-emerald-100 text-emerald-900';
    if (status === 'closed') return 'bg-black/10 text-[#5C636A]';
    return 'bg-amber-100 text-amber-900';
  }

  waLink(wa: string): string {
    const digits = wa.replace(/\D/g, '');
    const normalized = digits.startsWith('62')
      ? digits
      : digits.startsWith('0')
        ? `62${digits.slice(1)}`
        : digits.startsWith('8')
          ? `62${digits}`
          : digits;
    return `https://wa.me/${normalized}`;
  }

  exportCsv(): void {
    const r = this.selectedBatch();
    if (!r) return;

    const headers = [
      'Kode Batch',
      'Nama Batch',
      'Tanggal',
      'Jam',
      'Lokasi',
      'Status',
      'Total Peserta Batch',
      'Estimasi Dewasa',
      'Estimasi Anak',
      'Hadir Registrasi',
      'Persentase Registrasi (%)',
      'Belum Registrasi',
      'Nama Belum Registrasi',
      'Snack Dewasa',
      'Snack Anak',
      'Klaim Makan Siang',
      'Persentase Makan Siang (%)',
      'Lunch Dewasa',
      'Lunch Anak',
    ];

    const escapeCsv = (val: string | number): string => {
      const s = String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };

    const rowValues = [
      r.code,
      r.name,
      r.visitDate,
      `${r.startTime}-${r.endTime}`,
      r.location,
      r.status,
      r.registeredUsersCount,
      r.expectedAdults,
      r.expectedChildren,
      r.registrasiCount,
      r.registrasiRate,
      r.unregisteredCount,
      (r.unregisteredParticipants ?? [])
        .map((p) => `${p.username} - ${p.name}`)
        .join('; '),
      r.registrasiAdults,
      r.registrasiChildren,
      r.lunchCount,
      r.lunchRate,
      r.lunchAdults,
      r.lunchChildren,
    ];

    const csv = [
      headers.map(escapeCsv).join(','),
      rowValues.map(escapeCsv).join(','),
    ].join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporting-${r.code.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
