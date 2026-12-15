import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AttendanceCheckpoint } from '../../../core/models/attendance.models';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

@Component({
  selector: 'app-qr-scanner-panel',
  imports: [DatePipe, FormsModule, AppIconComponent],
  template: `
    <section class="grid min-w-0 gap-4">
      <!-- Checkpoint Selector + Camera Controls -->
      <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold tracking-tight text-[#14171A]">
              Scan QR Panitia
            </h2>
            <p class="text-xs text-[#5C636A]">
              Pilih checkpoint acara lalu scan QR peserta untuk melihat jumlah Dewasa &amp; Anak-anak.
            </p>
          </div>

          <div class="inline-flex rounded-xl border border-black/10 bg-[#F7F8F5] p-1">
            <button
              type="button"
              class="rounded-lg px-3.5 py-2 text-xs font-bold transition-all"
              [class]="
                checkpoint() === 'registrasi'
                  ? 'bg-[#D91E2A] text-white shadow-xs'
                  : 'text-[#5C636A] hover:text-[#14171A]'
              "
              (click)="checkpoint.set('registrasi')"
            >
              1. Registrasi &amp; Snack
            </button>
            <button
              type="button"
              class="rounded-lg px-3.5 py-2 text-xs font-bold transition-all"
              [class]="
                checkpoint() === 'lunch'
                  ? 'bg-[#D91E2A] text-white shadow-xs'
                  : 'text-[#5C636A] hover:text-[#14171A]'
              "
              (click)="checkpoint.set('lunch')"
            >
              2. Makan Siang (Lunch)
            </button>
          </div>
        </div>

        <div class="mt-4 rounded-xl border border-black/10 bg-[#F7F8F5] p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label
              for="scan-active-batch"
              class="text-xs font-bold text-[#14171A]"
            >
              Sesi / Batch Aktif Scan
            </label>
            @if (selectedBatch(); as batch) {
              <span class="font-mono-tabular rounded-full bg-[#3E9A2B]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#2E7A1F]">
                Aktif: {{ batch.code }} · {{ batch.startTime }} - {{ batch.endTime }}
              </span>
            } @else {
              <span class="font-mono-tabular rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                Wajib pilih sesi batch dulu
              </span>
            }
          </div>
          <select
            id="scan-active-batch"
            aria-label="Pilih batch sesi aktif untuk scan"
            [value]="state.activeScanBatchId() ? '' + state.activeScanBatchId() : ''"
            (change)="onActiveBatchChange($any($event.target).value)"
            class="mt-2 h-10 w-full rounded-xl border border-black/15 bg-white px-3 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A]"
          >
            <option value="">-- Pilih Batch Sesi Aktif --</option>
            @for (b of activeBatches(); track b.id) {
              <option [value]="'' + b.id">
                {{ b.code }} · {{ b.name }} ({{ b.startTime }} - {{ b.endTime }})
              </option>
            }
          </select>
          @if (!state.activeScanBatchId()) {
            <p class="mt-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
              Pilih batch sesi aktif terlebih dahulu sebelum mengaktifkan kamera atau scan peserta.
            </p>
          }
        </div>

        <div class="mt-4 grid min-w-0 gap-4 lg:grid-cols-12">
          <!-- Camera / Manual Input (5 cols) -->
          <div class="grid min-w-0 gap-3 lg:col-span-5">
            <div class="overflow-hidden rounded-2xl border border-black/10 bg-[#14171A] p-3 text-white">
              <div
                #readerHost
                id="qr-reader-host"
                class="min-h-[220px] w-full overflow-hidden rounded-xl bg-black/40"
              ></div>

              <div class="mt-3 flex flex-wrap gap-2">
                @if (!cameraActive()) {
                  <button
                    type="button"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                    [disabled]="!state.activeScanBatchId()"
                    (click)="startCamera()"
                  >
                    <app-icon name="qr-code" [size]="15" />
                    <span>Aktifkan Kamera QR</span>
                  </button>
                } @else {
                  <button
                    type="button"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white"
                    (click)="stopCamera()"
                  >
                    <span>Matikan Kamera</span>
                  </button>
                }
              </div>
            </div>

            <!-- Manual NPK / Code Input + iOS Photo Scan Fallback -->
            <div class="flex flex-wrap gap-2">
              <label
                class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-bold text-[#14171A] transition-colors"
                [class]="
                  state.activeScanBatchId()
                    ? 'cursor-pointer hover:bg-white'
                    : 'cursor-not-allowed opacity-50'
                "
              >
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  class="sr-only"
                  [disabled]="!state.activeScanBatchId()"
                  (change)="onQrImageSelected($event)"
                />
                <app-icon name="qr-code" [size]="14" />
                <span>Ambil Foto / Galeri QR</span>
              </label>
            </div>

            <form class="flex gap-2" (ngSubmit)="submitManualCode()">
              <input
                type="text"
                name="manualCode"
                [(ngModel)]="manualCode"
                [disabled]="!state.activeScanBatchId()"
                placeholder="Atau ketik NPK / kode QR..."
                class="h-10 flex-1 rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-medium text-[#14171A] outline-none placeholder:text-[#5C636A] focus:border-[#D91E2A] focus:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="submit"
                class="inline-flex h-10 items-center rounded-xl bg-[#14171A] px-4 text-xs font-bold text-white disabled:opacity-50"
                [disabled]="!state.activeScanBatchId() || state.attendanceScanning() || !manualCode.trim()"
              >
                Cari
              </button>
            </form>

            @if (cameraError()) {
              <p class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-2 text-xs font-medium text-[#B3121D]">
                {{ cameraError() }}
              </p>
            }
          </div>

          <!-- Scan Result Card (7 cols) -->
          <div class="min-w-0 lg:col-span-7">
            @if (state.scanError()) {
              <p
                class="mb-3 rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-3 text-xs font-semibold text-[#B3121D]"
                role="alert"
              >
                {{ state.scanError() }}
              </p>
            }
            @if (state.scanFeedback()) {
              <p
                class="mb-3 rounded-xl border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 px-4 py-3 text-xs font-semibold text-[#2E7A1F]"
                role="status"
              >
                {{ state.scanFeedback() }}
              </p>
            }

            @if (state.scannedPreview(); as preview) {
              <div class="rounded-2xl border border-black/10 bg-[#F7F8F5] p-5">
                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                      NPK {{ preview.user.username }}
                      @if (preview.batch) {
                        · {{ preview.batch.code }}
                      }
                    </span>
                    <h3 class="mt-0.5 text-lg font-extrabold tracking-tight text-[#14171A]">
                      {{ preview.user.name }}
                    </h3>
                    <p class="text-xs text-[#5C636A]">
                      Status Keluarga: <strong class="text-[#14171A]">{{ preview.user.familyStatus || '-' }}</strong>
                    </p>
                  </div>

                  <span
                    class="font-mono-tabular rounded-full px-3 py-1 text-[10px] font-bold uppercase"
                    [class]="
                      checkpoint() === 'registrasi'
                        ? preview.canScanRegistrasi
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-[#3E9A2B]/15 text-[#2E7A1F]'
                        : preview.canScanLunch
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-[#D91E2A]/15 text-[#B3121D]'
                    "
                  >
                    @if (checkpoint() === 'registrasi') {
                      {{ preview.canScanRegistrasi ? 'Siap Registrasi' : 'Sudah Registrasi' }}
                    } @else {
                      {{ preview.canScanLunch ? 'Siap Makan Siang' : (preview.lunchBlockedReason || 'Tidak Bisa Scan') }}
                    }
                  </span>
                </div>

                <!-- BIG PORTION NUMBERS FOR COMMITTEE -->
                <div class="mt-4 grid grid-cols-2 gap-3">
                  <div class="rounded-2xl border-2 border-sky-300 bg-white p-4 text-center">
                    <span class="font-mono-tabular text-xs font-bold uppercase text-sky-800">
                      JUMLAH DEWASA
                    </span>
                    <p class="font-mono-tabular mt-1 text-4xl font-black text-sky-950">
                      {{ preview.portions.totalAdults }}
                    </p>
                    <p class="mt-1 text-[11px] text-[#5C636A]">
                      Karyawan + Istri ({{ preview.portions.spouseCount }}) + Anak &gt;10th ({{ preview.portions.adultChildrenCount }})
                    </p>
                  </div>

                  <div class="rounded-2xl border-2 border-amber-300 bg-white p-4 text-center">
                    <span class="font-mono-tabular text-xs font-bold uppercase text-amber-800">
                      JUMLAH ANAK-ANAK
                    </span>
                    <p class="font-mono-tabular mt-1 text-4xl font-black text-amber-950">
                      {{ preview.portions.totalChildren }}
                    </p>
                    <p class="mt-1 text-[11px] text-[#5C636A]">
                      Anak usia ≤ 10 tahun
                    </p>
                  </div>
                </div>

                <!-- Children Breakdown -->
                @if (preview.children.length > 0) {
                  <div class="mt-3 rounded-xl border border-black/10 bg-white p-3">
                    <p class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                      Rincian Anak ({{ preview.children.length }})
                    </p>
                    <ul class="mt-2 grid list-none gap-1.5 p-0 text-xs">
                      @for (c of preview.children; track c.id) {
                        <li class="flex items-center justify-between gap-2">
                          <span class="font-medium text-[#14171A]">
                            {{ c.childOrder }}. {{ c.name }} ({{ c.ageRange }})
                          </span>
                          <span
                            class="font-mono-tabular rounded-full px-2 py-0.5 text-[10px] font-bold"
                            [class]="c.isAdultPortion ? 'bg-sky-100 text-sky-900' : 'bg-amber-100 text-amber-900'"
                          >
                            {{ c.isAdultPortion ? 'Dewasa' : 'Anak' }}
                          </span>
                        </li>
                      }
                    </ul>
                  </div>
                }

                <!-- Confirm Action -->
                <div class="mt-4 flex flex-wrap gap-2">
                  @if (checkpoint() === 'registrasi') {
                    <button
                      type="button"
                      class="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#D91E2A] px-5 text-xs font-bold text-white transition-all hover:brightness-95 disabled:opacity-50"
                      [disabled]="!preview.canScanRegistrasi || state.attendanceScanning()"
                      (click)="confirmScan(preview.user.qrToken)"
                    >
                      <span>
                        {{ preview.canScanRegistrasi ? 'Konfirmasi Registrasi & Berikan Snack' : 'Sudah Registrasi' }}
                      </span>
                    </button>
                  } @else {
                    <button
                      type="button"
                      class="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#D91E2A] px-5 text-xs font-bold text-white transition-all hover:brightness-95 disabled:opacity-50"
                      [disabled]="!preview.canScanLunch || state.attendanceScanning()"
                      (click)="confirmScan(preview.user.qrToken)"
                    >
                      <span>
                        {{ preview.canScanLunch ? 'Konfirmasi & Berikan Makan Siang' : (preview.lunchBlockedReason || 'Tidak Dapat Diklaim') }}
                      </span>
                    </button>
                  }
                </div>
              </div>
            } @else {
              <div class="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#F7F8F5] p-6 text-center">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#D91E2A] shadow-2xs">
                  <app-icon name="qr-code" [size]="24" />
                </div>
                <p class="mt-3 text-sm font-bold text-[#14171A]">
                  Menunggu Scan QR Peserta
                </p>
                <p class="mt-1 max-w-xs text-xs text-[#5C636A]">
                  Arahkan kamera ke QR Code peserta atau masukkan NPK di kolom sebelah kiri.
                </p>
              </div>
            }
          </div>
        </div>
      </article>

      <!-- Live Summary Totals -->
      @if (state.attendanceSummary(); as summary) {
        <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-bold tracking-tight text-[#14171A]">
              Rekap Distribusi Panitia
              @if (selectedBatch(); as batch) {
                <span class="font-mono-tabular ml-1 text-xs font-semibold text-[#5C636A]">
                  · {{ batch.code }}
                </span>
              }
            </h3>
            <button
              type="button"
              class="inline-flex h-8 items-center gap-1 rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 text-[11px] font-semibold text-[#14171A]"
              (click)="state.loadAttendanceSummary(state.activeScanBatchId() ?? undefined)"
            >
              <app-icon name="refresh" [size]="13" />
              <span>Refresh</span>
            </button>
          </div>

          <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <span class="font-mono-tabular text-[10px] font-bold uppercase text-[#5C636A]">Registrasi Hadir</span>
              <p class="font-mono-tabular mt-1 text-2xl font-extrabold text-[#14171A]">{{ summary.registrasiCount }}</p>
            </div>
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <span class="font-mono-tabular text-[10px] font-bold uppercase text-[#5C636A]">Snack (Dewasa / Anak)</span>
              <p class="font-mono-tabular mt-1 text-2xl font-extrabold text-[#14171A]">
                {{ summary.registrasiAdults }} <span class="text-sm font-semibold text-[#5C636A]">/ {{ summary.registrasiChildren }}</span>
              </p>
            </div>
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <span class="font-mono-tabular text-[10px] font-bold uppercase text-[#5C636A]">Klaim Makan Siang</span>
              <p class="font-mono-tabular mt-1 text-2xl font-extrabold text-[#14171A]">{{ summary.lunchCount }}</p>
            </div>
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <span class="font-mono-tabular text-[10px] font-bold uppercase text-[#5C636A]">Lunch (Dewasa / Anak)</span>
              <p class="font-mono-tabular mt-1 text-2xl font-extrabold text-[#14171A]">
                {{ summary.lunchAdults }} <span class="text-sm font-semibold text-[#5C636A]">/ {{ summary.lunchChildren }}</span>
              </p>
            </div>
          </div>

          <!-- Tabs: Checkpoint-specific Scanned vs Unscanned -->
          <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-3">
            <div class="inline-flex flex-wrap rounded-xl border border-black/10 bg-[#F7F8F5] p-1">
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 text-xs font-bold transition-all"
                [class]="
                  summaryTab() === 'scanned'
                    ? 'bg-[#14171A] text-white shadow-2xs'
                    : 'text-[#5C636A] hover:text-[#14171A]'
                "
                (click)="summaryTab.set('scanned')"
              >
                @if (checkpoint() === 'registrasi') {
                  Scan Registrasi ({{ registrasiScansList().length }})
                } @else {
                  Scan Makan Siang ({{ lunchScansList().length }})
                }
              </button>
              <button
                type="button"
                class="rounded-lg px-3 py-1.5 text-xs font-bold transition-all"
                [class]="
                  summaryTab() === 'unscanned'
                    ? 'bg-[#D91E2A] text-white shadow-2xs'
                    : 'text-[#5C636A] hover:text-[#14171A]'
                "
                (click)="summaryTab.set('unscanned')"
              >
                @if (checkpoint() === 'registrasi') {
                  Belum Registrasi ({{ (summary.unregisteredParticipants ?? []).length }})
                } @else {
                  Belum Makan Siang ({{ (summary.unclaimedLunchParticipants ?? []).length }})
                }
              </button>
            </div>

            <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              @if (!state.activeScanBatchId()) {
                <select
                  aria-label="Filter batch aktif"
                  [value]="'' + unregisteredBatchFilter()"
                  (change)="setUnregisteredBatchFilter($any($event.target).value)"
                  class="h-8 flex-1 rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white sm:flex-none"
                >
                  <option value="all">Semua Batch</option>
                  @for (b of activeBatches(); track b.id) {
                    <option [value]="'' + b.id">{{ b.code }}</option>
                  }
                </select>
              }
              <input
                type="search"
                [value]="unregisteredQuery()"
                (input)="unregisteredQuery.set($any($event.target).value)"
                placeholder="Cari NPK / nama / batch..."
                class="h-8 flex-1 rounded-lg border border-black/10 bg-[#F7F8F5] px-3 text-xs font-medium text-[#14171A] outline-none placeholder:text-[#5C636A] focus:border-[#D91E2A] focus:bg-white sm:w-52 sm:flex-none"
              />
            </div>
          </div>

          @if (summaryTab() === 'scanned') {
            @if (filteredScannedRows().length > 0) {
              <!-- Mobile Card List -->
              <ul class="mt-3 grid list-none gap-2 p-0 sm:hidden">
                @for (row of filteredScannedRows(); track row.id) {
                  <li class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3 text-xs">
                    <div class="flex items-start justify-between gap-2">
                      <p class="min-w-0 break-words font-semibold text-[#14171A]">
                        {{ row.username }} · {{ row.name }}
                      </p>
                      <span class="font-mono-tabular shrink-0 rounded-full border border-black/10 bg-white px-2 py-0.5 text-[10px] font-bold text-[#14171A]">
                        {{ row.batchCode || '-' }}
                      </span>
                    </div>
                    <div class="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#5C636A]">
                      <span class="font-mono-tabular">{{ row.scannedAt | date: 'HH:mm:ss' }}</span>
                      <span class="font-mono-tabular font-semibold text-[#14171A]">
                        Dewasa: <strong>{{ row.adultCount }}</strong> · Anak: <strong>{{ row.childCount }}</strong>
                      </span>
                    </div>
                  </li>
                }
              </ul>

              <!-- Desktop / Tablet Table -->
              <div class="mt-3 hidden overflow-x-auto rounded-xl border border-black/10 sm:block">
                <table class="w-full min-w-[560px] border-collapse text-left text-xs">
                  <thead class="border-b border-black/10 bg-[#F7F8F5]">
                    <tr>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Waktu</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Peserta</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Batch</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Dewasa</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Anak</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-black/10">
                    @for (row of filteredScannedRows(); track row.id) {
                      <tr>
                        <td class="font-mono-tabular px-3 py-2 text-[#5C636A]">
                          {{ row.scannedAt | date: 'HH:mm:ss' }}
                        </td>
                        <td class="px-3 py-2 font-semibold text-[#14171A]">
                          {{ row.username }} · {{ row.name }}
                        </td>
                        <td class="font-mono-tabular px-3 py-2 text-[#5C636A]">
                          {{ row.batchCode || '-' }}
                        </td>
                        <td class="font-mono-tabular px-3 py-2 font-bold">{{ row.adultCount }}</td>
                        <td class="font-mono-tabular px-3 py-2 font-bold">{{ row.childCount }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="mt-3 rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-6 text-center text-xs text-[#5C636A]">
                @if (unregisteredQuery().trim() || unregisteredBatchFilter() !== 'all') {
                  Tidak ada data scan yang cocok dengan filter.
                } @else if (checkpoint() === 'registrasi') {
                  Belum ada peserta yang melakukan scan registrasi.
                } @else {
                  Belum ada peserta yang melakukan scan makan siang.
                }
              </p>
            }
          } @else {
            @if (filteredUnscannedParticipants().length > 0) {
              <!-- Mobile Card List -->
              <ul class="mt-3 grid list-none gap-2 p-0 sm:hidden">
                @for (p of filteredUnscannedParticipants(); track p.id) {
                  <li class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3 text-xs">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <p class="font-mono-tabular text-[11px] font-bold text-[#5C636A]">
                          NPK {{ p.username }}
                          @if (p.batchCode) {
                            · {{ p.batchCode }}
                          }
                          @if (checkpoint() === 'lunch' && p.hasRegistrasi === false) {
                            <span class="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Belum Reg
                            </span>
                          }
                        </p>
                        <p class="mt-0.5 break-words font-semibold text-[#14171A]">
                          {{ p.name }}
                        </p>
                        <p class="mt-0.5 text-[11px] text-[#5C636A]">
                          WA: {{ p.wa || '-' }}
                        </p>
                      </div>
                      <button
                        type="button"
                        class="shrink-0 rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#14171A] disabled:cursor-not-allowed disabled:opacity-50"
                        [disabled]="!state.activeScanBatchId()"
                        (click)="selectUnregistered(p.username)"
                      >
                        Pilih
                      </button>
                    </div>
                  </li>
                }
              </ul>

              <!-- Desktop / Tablet Table -->
              <div class="mt-3 hidden overflow-x-auto rounded-xl border border-black/10 sm:block">
                <table class="w-full min-w-[560px] border-collapse text-left text-xs">
                  <thead class="border-b border-black/10 bg-[#F7F8F5]">
                    <tr>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">NPK</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Nama Peserta</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">Batch</th>
                      <th class="px-3 py-2 font-semibold text-[#5C636A]">No. WA</th>
                      <th class="px-3 py-2 text-right font-semibold text-[#5C636A]">Aksi</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-black/10">
                    @for (p of filteredUnscannedParticipants(); track p.id) {
                      <tr>
                        <td class="font-mono-tabular px-3 py-2 font-semibold text-[#14171A]">
                          {{ p.username }}
                        </td>
                        <td class="px-3 py-2 font-semibold text-[#14171A]">
                          {{ p.name }}
                          @if (checkpoint() === 'lunch' && p.hasRegistrasi === false) {
                            <span class="font-mono-tabular ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                              Belum Reg
                            </span>
                          }
                        </td>
                        <td class="font-mono-tabular px-3 py-2 text-[#5C636A]">
                          {{ p.batchCode || '-' }}
                        </td>
                        <td class="font-mono-tabular px-3 py-2 text-[#5C636A]">
                          {{ p.wa || '-' }}
                        </td>
                        <td class="px-3 py-2 text-right">
                          <button
                            type="button"
                            class="rounded-lg border border-black/10 bg-[#F7F8F5] px-2.5 py-1 text-[11px] font-bold text-[#14171A] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                            [disabled]="!state.activeScanBatchId()"
                            (click)="selectUnregistered(p.username)"
                          >
                            Pilih
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            } @else {
              <p class="mt-3 rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-6 text-center text-xs text-[#5C636A]">
                @if (unregisteredQuery().trim() || unregisteredBatchFilter() !== 'all') {
                  Tidak ada peserta yang cocok dengan pencarian.
                } @else if (checkpoint() === 'registrasi') {
                  Seluruh peserta sudah melakukan registrasi.
                } @else {
                  Seluruh peserta sudah melakukan scan makan siang.
                }
              </p>
            }
          }
        </article>
      }
    </section>
  `,
})
export class QrScannerPanelComponent implements OnInit {
  readonly state = inject(HomeDashboardStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly readerHost =
    viewChild<ElementRef<HTMLDivElement>>('readerHost');

  readonly checkpoint = signal<AttendanceCheckpoint>('registrasi');
  readonly summaryTab = signal<'scanned' | 'unscanned'>('scanned');
  readonly unregisteredBatchFilter = signal<'all' | number>('all');
  readonly activeBatches = computed(() =>
    this.state.batches().filter((b) => b.status === 'open'),
  );
  readonly selectedBatch = computed(() => {
    const id = this.state.activeScanBatchId();
    if (!id) return null;
    return this.activeBatches().find((b) => b.id === id) ?? null;
  });
  readonly unregisteredQuery = signal<string>('');
  readonly registrasiScansList = computed(() => {
    const summary = this.state.attendanceSummary();
    if (!summary) return [];
    return (
      summary.registrasiScans ??
      summary.recentScans.filter((s) => s.checkpoint === 'registrasi')
    );
  });
  readonly lunchScansList = computed(() => {
    const summary = this.state.attendanceSummary();
    if (!summary) return [];
    return (
      summary.lunchScans ??
      summary.recentScans.filter((s) => s.checkpoint === 'lunch')
    );
  });
  readonly filteredScannedRows = computed(() => {
    const list =
      this.checkpoint() === 'registrasi'
        ? this.registrasiScansList()
        : this.lunchScansList();
    return list.filter((row) => this.matchesTableFilter(row));
  });
  readonly filteredUnscannedParticipants = computed(() => {
    const summary = this.state.attendanceSummary();
    if (!summary) return [];
    const list =
      this.checkpoint() === 'registrasi'
        ? (summary.unregisteredParticipants ?? [])
        : (summary.unclaimedLunchParticipants ?? []);
    return list.filter((p) => this.matchesTableFilter(p));
  });

  private matchesTableFilter(item: {
    batchId?: number | null;
    username: string;
    name: string;
    batchCode: string | null;
  }): boolean {
    const batchFilter = this.unregisteredBatchFilter();
    const q = this.unregisteredQuery().trim().toLowerCase();
    const matchBatch = batchFilter === 'all' || item.batchId === batchFilter;
    const matchQuery =
      !q ||
      item.username.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      (item.batchCode ?? '').toLowerCase().includes(q);
    return matchBatch && matchQuery;
  }
  readonly cameraActive = signal<boolean>(false);
  readonly cameraError = signal<string | null>(null);
  manualCode = '';

  private scannerInstance: { stop: () => Promise<void>; clear: () => void } | null = null;
  private lastDecoded = '';
  private lastDecodedAt = 0;

  ngOnInit(): void {
    this.state.loadAttendanceSummary(
      this.state.activeScanBatchId() ?? undefined,
    );
    if (this.state.batches().length === 0) {
      this.state.loadBatches();
    }
    this.destroyRef.onDestroy(() => {
      void this.stopCamera();
    });
  }

  onActiveBatchChange(raw: string): void {
    const parsed = Number(raw);
    const batchId = raw && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    if (!batchId && this.cameraActive()) {
      void this.stopCamera();
    }
    this.unregisteredBatchFilter.set('all');
    this.state.setActiveScanBatch(batchId);
  }

  async startCamera(): Promise<void> {
    if (!this.state.activeScanBatchId()) {
      this.cameraError.set('Pilih batch sesi aktif terlebih dahulu.');
      return;
    }
    this.cameraError.set(null);
    const hostEl = this.readerHost()?.nativeElement;
    if (!hostEl) return;

    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      this.cameraError.set(
        'Kamera langsung di Safari/iOS memerlukan HTTPS. Gunakan tombol "Ambil Foto / Galeri QR" atau input NPK manual.',
      );
      return;
    }

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      const scanner = new Html5Qrcode(hostEl.id);
      this.scannerInstance = scanner;

      const config = {
        fps: 10,
        qrbox: { width: 220, height: 220 },
        aspectRatio: 1,
      };
      const onSuccess = (decodedText: string) => {
        const now = Date.now();
        if (decodedText === this.lastDecoded && now - this.lastDecodedAt < 2500) {
          return;
        }
        this.lastDecoded = decodedText;
        this.lastDecodedAt = now;
        this.state.previewAttendanceCode(decodedText);
      };
      const onMiss = () => {
        // Ignore per-frame decode misses
      };

      try {
        await scanner.start(
          { facingMode: 'environment' },
          config,
          onSuccess,
          onMiss,
        );
      } catch {
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras.length) {
          throw new Error('NO_CAMERA');
        }
        const preferred =
          cameras.find((c) => /back|rear|environment/i.test(c.label)) ??
          cameras[cameras.length - 1];
        await scanner.start(preferred.id, config, onSuccess, onMiss);
      }

      const video = hostEl.querySelector('video');
      if (video) {
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.muted = true;
      }

      this.cameraActive.set(true);
    } catch {
      this.cameraError.set(
        'Kamera tidak dapat diakses. Pastikan izin kamera Safari/browser aktif, atau gunakan "Ambil Foto / Galeri QR" / input NPK.',
      );
      this.cameraActive.set(false);
    }
  }

  async onQrImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file) return;
    if (!this.state.activeScanBatchId()) {
      this.cameraError.set('Pilih batch sesi aktif terlebih dahulu.');
      return;
    }

    this.cameraError.set(null);
    const hostEl = this.readerHost()?.nativeElement;
    if (!hostEl) return;

    try {
      if (this.cameraActive()) {
        await this.stopCamera();
      }
      const { Html5Qrcode } = await import('html5-qrcode');
      const fileScanner = new Html5Qrcode(hostEl.id);
      const decodedText = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      this.state.previewAttendanceCode(decodedText);
    } catch {
      this.cameraError.set(
        'QR Code pada foto tidak terbaca. Pastikan foto jelas atau ketik NPK manual.',
      );
    }
  }

  async stopCamera(): Promise<void> {
    const scanner = this.scannerInstance;
    this.scannerInstance = null;
    this.cameraActive.set(false);
    if (!scanner) return;
    try {
      await scanner.stop();
      scanner.clear();
    } catch {
      // Ignore stop errors if already stopped
    }
  }

  submitManualCode(): void {
    if (!this.state.activeScanBatchId()) return;
    const code = this.manualCode.trim();
    if (!code) return;
    this.state.previewAttendanceCode(code);
  }

  confirmScan(code: string): void {
    if (!this.state.activeScanBatchId()) return;
    this.state.recordAttendanceScan(code, this.checkpoint());
  }

  selectUnregistered(username: string): void {
    if (!this.state.activeScanBatchId()) return;
    this.manualCode = username;
    this.state.previewAttendanceCode(username);
  }

  setUnregisteredBatchFilter(raw: string): void {
    if (raw === 'all') {
      this.unregisteredBatchFilter.set('all');
      return;
    }
    const parsed = Number(raw);
    this.unregisteredBatchFilter.set(
      Number.isFinite(parsed) && parsed > 0 ? parsed : 'all',
    );
  }
}
