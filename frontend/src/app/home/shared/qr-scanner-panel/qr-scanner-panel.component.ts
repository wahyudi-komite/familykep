import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { Html5Qrcode as Html5QrcodeInstance } from 'html5-qrcode';
import { AttendanceCheckpoint } from '../../../core/models/attendance.models';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

type CameraFacing = 'environment' | 'user';
type CameraStartTarget = string | { facingMode: CameraFacing };

interface CameraDeviceInfo {
  id: string;
  label: string;
}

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
              Scan QR
            </h2>
            <p class="hidden text-xs text-[#5C636A] sm:block">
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

              <!-- Pilihan kamera depan / belakang -->
              <div class="mt-3">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-white/60">
                    Pilih Kamera
                  </span>
                  @if (cameraActive() && activeCameraLabel()) {
                    <span
                      class="max-w-[65%] truncate text-[10px] font-medium text-white/60"
                      [title]="activeCameraLabel()"
                    >
                      {{ activeCameraLabel() }}
                    </span>
                  }
                </div>
                <div
                  class="mt-1.5 inline-flex w-full rounded-xl border border-white/15 bg-white/10 p-1"
                  role="group"
                  aria-label="Pilih kamera depan atau belakang"
                >
                  <button
                    type="button"
                    class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50"
                    [class]="
                      cameraFacing() === 'environment'
                        ? 'bg-white text-[#14171A] shadow-xs'
                        : 'text-white/70 hover:text-white'
                    "
                    [disabled]="cameraBusy()"
                    [attr.aria-pressed]="cameraFacing() === 'environment'"
                    (click)="selectCameraFacing('environment')"
                  >
                    <app-icon name="camera" [size]="14" />
                    <span>Belakang</span>
                  </button>
                  <button
                    type="button"
                    class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-50"
                    [class]="
                      cameraFacing() === 'user'
                        ? 'bg-white text-[#14171A] shadow-xs'
                        : 'text-white/70 hover:text-white'
                    "
                    [disabled]="cameraBusy()"
                    [attr.aria-pressed]="cameraFacing() === 'user'"
                    (click)="selectCameraFacing('user')"
                  >
                    <app-icon name="switch-camera" [size]="14" />
                    <span>Depan</span>
                  </button>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap gap-2">
                @if (!cameraActive()) {
                  <button
                    type="button"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
                    [disabled]="!state.activeScanBatchId() || cameraBusy()"
                    (click)="startCamera()"
                  >
                    <app-icon name="qr-code" [size]="15" />
                    <span>{{ cameraBusy() ? 'Membuka Kamera...' : 'Aktifkan Kamera QR' }}</span>
                  </button>
                } @else {
                  <button
                    type="button"
                    class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white disabled:opacity-50"
                    [disabled]="cameraBusy()"
                    (click)="stopCamera()"
                  >
                    <span>Matikan Kamera</span>
                  </button>
                }
              </div>
            </div>

            <!-- Manual NPK / Code Input -->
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
              <div class="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#F7F8F5] p-6 text-center">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#D91E2A] shadow-2xs">
                  <app-icon name="qr-code" [size]="24" />
                </div>
                <p class="mt-3 text-sm font-bold text-[#14171A]">
                  {{ preview.user.name }} ({{ preview.user.username }})
                </p>
                <p class="mt-1 max-w-xs text-xs text-[#5C636A]">
                  Dewasa: <strong>{{ preview.portions.totalAdults }}</strong> · Anak-anak: <strong>{{ preview.portions.totalChildren }}</strong>
                </p>
                <button
                  type="button"
                  class="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#14171A] px-4 text-xs font-bold text-white"
                  (click)="previewPopupOpen.set(true)"
                >
                  <span>Buka Detail Scan</span>
                </button>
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
      <!-- Scan Result Popup Modal -->
      @if (previewPopupOpen() && state.scannedPreview(); as preview) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Detail Hasil Scan Peserta"
          (click)="closePreviewPopup()"
        >
          <div
            class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-black/10 bg-[#F7F8F5] p-5 shadow-2xl"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-start justify-between gap-3">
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

              <div class="flex items-center gap-2">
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

                <button
                  type="button"
                  aria-label="Tutup popup hasil scan"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 bg-white text-[#5C636A] hover:text-[#14171A]"
                  (click)="closePreviewPopup()"
                >
                  <app-icon name="x" [size]="16" />
                </button>
              </div>
            </div>

            @if (state.scanError()) {
              <p
                class="mt-3 rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-4 py-2.5 text-xs font-semibold text-[#B3121D]"
                role="alert"
              >
                {{ state.scanError() }}
              </p>
            }
            @if (state.scanFeedback()) {
              <p
                class="mt-3 rounded-xl border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 px-4 py-2.5 text-xs font-semibold text-[#2E7A1F]"
                role="status"
              >
                {{ state.scanFeedback() }}
              </p>
            }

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

            <!-- Confirm & Close Actions -->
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
              <button
                type="button"
                class="inline-flex h-11 items-center justify-center rounded-xl border border-black/15 bg-white px-4 text-xs font-bold text-[#14171A] hover:bg-black/5"
                (click)="closePreviewPopup()"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      }
      <!-- Success Notification Dialog -->
      @if (successDialogOpen()) {
        <div
          class="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scan-success-title"
          (click)="closeSuccessDialog()"
        >
          <div
            class="w-full max-w-sm rounded-2xl border border-black/10 bg-white p-6 text-center shadow-2xl"
            (click)="$event.stopPropagation()"
          >
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#3E9A2B]/15 text-[#2E7A1F]">
              <app-icon name="check-circle" [size]="30" />
            </div>
            <h3
              id="scan-success-title"
              class="mt-3 text-base font-extrabold tracking-tight text-[#14171A]"
            >
              Scan Berhasil
            </h3>
            <p
              class="mt-1.5 text-xs font-medium leading-relaxed text-[#5C636A]"
              role="status"
            >
              {{ successMessage() }}
            </p>
            <button
              type="button"
              class="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#3E9A2B] px-4 text-xs font-bold text-white transition-all hover:brightness-95 focus:outline-none focus:ring-2 focus:ring-[#3E9A2B]/40"
              autofocus
              (click)="closeSuccessDialog()"
            >
              OK
            </button>
          </div>
        </div>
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
  readonly previewPopupOpen = signal<boolean>(false);
  readonly successDialogOpen = signal<boolean>(false);
  readonly successMessage = signal<string>('');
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
  readonly cameraStarting = signal<boolean>(false);
  readonly cameraError = signal<string | null>(null);
  /** Kamera yang dipilih: 'environment' = belakang, 'user' = depan. */
  readonly cameraFacing = signal<CameraFacing>('environment');
  readonly activeCameraLabel = signal<string | null>(null);
  manualCode = '';

  private scannerInstance: Html5QrcodeInstance | null = null;
  private lastDecoded = '';
  private lastDecodedAt = 0;
  private cameraQueue: Promise<void> = Promise.resolve();
  private pendingCameraTasks = 0;

  /** True saat ada operasi kamera yang sedang berjalan (buka/tutup/ganti kamera). */
  readonly cameraBusy = computed(() => this.cameraStarting());

  constructor() {
    effect(() => {
      if (this.state.scannedPreview()) {
        this.previewPopupOpen.set(true);
      }
    });
    effect(() => {
      const feedback = this.state.scanFeedback();
      if (feedback) {
        this.successMessage.set(feedback);
        this.previewPopupOpen.set(false);
        this.successDialogOpen.set(true);
      }
    });
  }

  ngOnInit(): void {
    this.state.loadAttendanceSummary(
      this.state.activeScanBatchId() ?? undefined,
    );
    if (this.state.batches().length === 0) {
      this.state.loadBatches();
    }
    this.destroyRef.onDestroy(() => {
      this.stopCamera();
    });
  }

  onActiveBatchChange(raw: string): void {
    const parsed = Number(raw);
    const batchId = raw && Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    if (!batchId && (this.cameraActive() || this.scannerInstance)) {
      this.stopCamera();
    }
    this.unregisteredBatchFilter.set('all');
    this.state.setActiveScanBatch(batchId);
  }

  startCamera(): void {
    if (!this.state.activeScanBatchId()) {
      this.cameraError.set('Pilih batch sesi aktif terlebih dahulu.');
      return;
    }
    // Cegah double-start (klik ganda / izin kamera masih menunggu) yang
    // menyebabkan dua elemen <video> tampil bertumpuk.
    if (this.cameraStarting() || this.cameraActive() || this.scannerInstance) {
      return;
    }
    if (!this.readerHost()?.nativeElement) return;

    if (
      typeof window !== 'undefined' &&
      !window.isSecureContext &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      this.cameraError.set(
        'Kamera langsung di Safari/iOS memerlukan HTTPS. Gunakan input NPK manual.',
      );
      return;
    }

    this.cameraError.set(null);
    void this.enqueueCameraTask(async () => {
      try {
        await this.openScanner();
      } catch (error) {
        await this.closeScanner();
        this.cameraError.set(this.describeCameraError(error));
      }
    });
  }

  selectCameraFacing(facing: CameraFacing): void {
    if (this.cameraFacing() === facing) return;
    this.cameraFacing.set(facing);
    // Belum ada kamera aktif: cukup simpan preferensi, kamera dibuka saat
    // tombol "Aktifkan Kamera QR" ditekan.
    if (!this.cameraActive() || this.cameraStarting()) return;
    if (!this.state.activeScanBatchId()) return;

    this.cameraError.set(null);
    void this.enqueueCameraTask(async () => {
      try {
        await this.closeScanner();
        await this.openScanner();
      } catch (error) {
        await this.closeScanner();
        this.cameraError.set(this.describeCameraError(error));
      }
    });
  }

  stopCamera(): void {
    if (!this.scannerInstance && !this.cameraActive() && this.pendingCameraTasks === 0) {
      return;
    }
    void this.enqueueCameraTask(() => this.closeScanner());
  }

  // ---------------------------------------------------------------------------
  // Camera internals
  // ---------------------------------------------------------------------------

  private enqueueCameraTask(task: () => Promise<void>): Promise<void> {
    this.pendingCameraTasks += 1;
    this.cameraStarting.set(true);
    const run = async () => {
      try {
        await task();
      } finally {
        this.pendingCameraTasks -= 1;
        if (this.pendingCameraTasks === 0) {
          this.cameraStarting.set(false);
        }
      }
    };
    const next = this.cameraQueue.then(run, run);
    this.cameraQueue = next.catch(() => undefined);
    return next;
  }

  private async openScanner(): Promise<void> {
    const hostEl = this.readerHost()?.nativeElement;
    if (!hostEl) return;

    await this.closeScanner();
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

    const facing = this.cameraFacing();
    const cameras = await this.readCameras(Html5Qrcode);
    const targets = this.buildCameraTargets(cameras, facing);

    let lastError: unknown = null;
    let activeTarget: CameraStartTarget | null = null;
    for (const target of targets) {
      try {
        await scanner.start(target, config, onSuccess, onMiss);
        activeTarget = target;
        break;
      } catch (error) {
        lastError = error;
        if (this.isPermissionError(error)) break;
        // Bersihkan sisa elemen dari percobaan yang gagal sebelum mencoba
        // target berikutnya agar preview tidak menumpuk.
        try {
          scanner.clear();
        } catch {
          // Ignore cleanup errors
        }
      }
    }

    if (activeTarget === null) {
      throw lastError ?? new Error('NO_CAMERA');
    }

    const video = hostEl.querySelector('video');
    if (video) {
      video.setAttribute('playsinline', 'true');
      video.setAttribute('webkit-playsinline', 'true');
      video.muted = true;
      // Preview kamera depan dicerminkan seperti cermin.
      video.style.transform = facing === 'user' ? 'scaleX(-1)' : '';
    }

    this.activeCameraLabel.set(this.describeTarget(activeTarget, cameras, facing));
    this.cameraActive.set(true);
  }

  private async closeScanner(): Promise<void> {
    const scanner = this.scannerInstance;
    this.scannerInstance = null;
    this.cameraActive.set(false);
    this.activeCameraLabel.set(null);
    if (scanner) {
      try {
        await scanner.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
      try {
        scanner.clear();
      } catch {
        // Ignore clear errors if still scanning
      }
    }
    const hostEl = this.readerHost()?.nativeElement;
    if (hostEl) {
      hostEl.innerHTML = '';
    }
  }

  private async readCameras(
    Html5QrcodeCtor: typeof import('html5-qrcode').Html5Qrcode,
  ): Promise<CameraDeviceInfo[]> {
    try {
      const cameras = await Html5QrcodeCtor.getCameras();
      return cameras.map((camera) => ({
        id: camera.id,
        label: camera.label ?? '',
      }));
    } catch {
      // Izin kamera belum diberikan / perangkat tidak mendukung enumerasi.
      // Fallback ke constraint facingMode saat start.
      return [];
    }
  }

  private buildCameraTargets(
    cameras: CameraDeviceInfo[],
    facing: CameraFacing,
  ): CameraStartTarget[] {
    const targets: CameraStartTarget[] = [];
    const add = (target: CameraStartTarget): void => {
      if (targets.length === 0 || !targets.includes(target)) {
        targets.push(target);
      }
    };

    const matcher =
      facing === 'environment'
        ? /(back|rear|environment|belakang)/i
        : /(front|user|depan|facetime)/i;
    const matched = cameras.find((camera) => matcher.test(camera.label));
    if (matched) add(matched.id);

    if (cameras.length === 1) {
      add(cameras[0].id);
    } else if (cameras.length > 1) {
      // Label kamera desktop sering tidak menyebut depan/belakang.
      add(facing === 'user' ? cameras[0].id : cameras[cameras.length - 1].id);
    }

    add({ facingMode: facing });
    for (const camera of cameras) {
      add(camera.id);
    }
    return targets;
  }

  private describeTarget(
    target: CameraStartTarget,
    cameras: CameraDeviceInfo[],
    facing: CameraFacing,
  ): string {
    if (typeof target === 'string') {
      const camera = cameras.find((item) => item.id === target);
      if (camera?.label) return camera.label;
    }
    return facing === 'user' ? 'Kamera depan' : 'Kamera belakang';
  }

  private isPermissionError(error: unknown): boolean {
    const message = this.errorText(error);
    return /notallowed|permission|denied|securityerror/i.test(message);
  }

  private describeCameraError(error: unknown): string {
    const message = this.errorText(error);
    if (/notallowed|permission|denied/i.test(message)) {
      return 'Akses kamera ditolak. Izinkan kamera untuk situs ini di pengaturan browser, lalu coba lagi.';
    }
    if (/notfound|devicesnotfound|no_camera/i.test(message)) {
      return 'Kamera tidak ditemukan. Gunakan input NPK manual.';
    }
    if (/notreadable|trackstarterror|could not start/i.test(message)) {
      return 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
    }
    return 'Kamera tidak dapat diakses. Pastikan izin kamera browser aktif, atau gunakan input NPK manual.';
  }

  private errorText(error: unknown): string {
    if (typeof error === 'string') return error;
    if (error instanceof Error) return error.message;
    if (error && typeof error === 'object') {
      const candidate = error as { name?: unknown; message?: unknown };
      return `${candidate.name ?? ''} ${candidate.message ?? ''}`;
    }
    return '';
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

  closePreviewPopup(): void {
    this.previewPopupOpen.set(false);
    this.manualCode = '';
  }

  closeSuccessDialog(): void {
    this.successDialogOpen.set(false);
    this.successMessage.set('');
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
