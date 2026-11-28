import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  AdminActivity,
  AdminAgendaItem,
  AdminAnnouncement,
  AdminBatch,
  AdminEmergencyContact,
  AdminFactoryRoute,
  AdminInformationPage,
  AdminMediaAsset,
  AdminParkingInfo,
  AdminPreparationItem,
  AdminSubBatch,
  AnnouncementScope,
  ScopedContentQuery,
} from '../../core/models/admin.models';
import { ContentScope, PublishStatus } from '../../core/models/domain.models';
import {
  AnnouncementPriority,
  EmergencyContactType,
  InformationCategory,
  PreparationCategory,
} from '../../core/models/public.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { AuthService } from '../../core/services/auth.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { nullIfBlank, publishStatusBadge } from '../shared/admin-helpers';

type ContentSection =
  | 'agenda'
  | 'route'
  | 'checklist'
  | 'parking'
  | 'activities'
  | 'information'
  | 'emergency'
  | 'announcements';

const CONTENT_SECTIONS: Array<{ id: ContentSection; label: string }> = [
  { id: 'agenda', label: 'Agenda' },
  { id: 'route', label: 'Factory Route' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'parking', label: 'Parkir' },
  { id: 'activities', label: 'Aktivitas' },
  { id: 'information', label: 'Venue Info' },
  { id: 'emergency', label: 'Kontak Darurat' },
  { id: 'announcements', label: 'Pengumuman' },
];

@Component({
  selector: 'app-admin-content',
  standalone: true,
  imports: [FormsModule, AppIconComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-xl font-bold text-slate-900">Konten Acara Multi-Scope</h1>
        <p class="text-sm text-slate-600">
          Kelola Agenda, Factory Visit Route, Checklist, Parkir, Aktivitas, Venue Info, Kontak Darurat, dan Pengumuman secara terpisah per Scope (<span class="font-semibold">GLOBAL / BATCH / SUB_BATCH</span>).
        </p>
      </div>

      <!-- Scope Selector Bar -->
      <section class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700">Scope Konten</label>
          <select
            [ngModel]="selectedScope()"
            (ngModelChange)="onScopeChange($event)"
            class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm font-semibold"
          >
            @if (authService.isSuperAdmin()) {
              <option value="GLOBAL">GLOBAL (Default Lintas Batch)</option>
            }
            <option value="BATCH">BATCH (Default Tingkat Batch)</option>
            <option value="SUB_BATCH">SUB_BATCH (Khusus Sub-batch)</option>
          </select>
        </div>

        @if (selectedScope() === 'BATCH' || selectedScope() === 'SUB_BATCH') {
          <div>
            <label class="block text-xs font-semibold text-slate-700">Pilih Batch</label>
            <select
              [ngModel]="selectedBatchId()"
              (ngModelChange)="onBatchChange($event)"
              class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
            >
              <option value="">-- Pilih Batch --</option>
              @for (b of batches(); track b.id) {
                <option [value]="b.id">{{ b.code }} — {{ b.name }}</option>
              }
            </select>
          </div>
        }

        @if (selectedScope() === 'SUB_BATCH') {
          <div>
            <label class="block text-xs font-semibold text-slate-700">Pilih Sub-batch</label>
            <select
              [ngModel]="selectedSubBatchId()"
              (ngModelChange)="onSubBatchChange($event)"
              class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
            >
              <option value="">-- Pilih Sub-batch --</option>
              @for (sub of filteredSubBatches(); track sub.id) {
                <option [value]="sub.id">{{ sub.code }} — {{ sub.name }}</option>
              }
            </select>
          </div>
        }
      </section>

      @if (!scopeReady()) {
        <div class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          Pilih target Batch/Sub-batch terlebih dahulu di atas untuk melihat dan membuat konten pada scope yang tepat.
        </div>
      }

      @if (feedbackMessage()) {
        <div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
          {{ feedbackMessage() }}
        </div>
      }
      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900">
          {{ errorMessage() }}
        </div>
      }

      <!-- Section Tabs -->
      <nav aria-label="Kategori konten acara" class="flex gap-2 overflow-x-auto pb-1">
        @for (sec of sections; track sec.id) {
          <button
            type="button"
            (click)="selectSection(sec.id)"
            [class]="
              activeSection() === sec.id
                ? 'min-h-[40px] shrink-0 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white'
                : 'min-h-[40px] shrink-0 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50'
            "
          >
            {{ sec.label }}
          </button>
        }
      </nav>

      @if (scopeReady()) {
        @switch (activeSection()) {
          <!-- 1. AGENDA -->
          @case ('agenda') {
            <section class="space-y-4">
              <form
                (ngSubmit)="saveAgenda()"
                class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-3"
              >
                <h2 class="text-base font-bold text-slate-900 sm:col-span-3">
                  {{ editingId() ? 'Edit Item Agenda' : 'Tambah Item Agenda' }}
                </h2>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Judul Agenda *</label>
                  <input
                    name="agTitle"
                    type="text"
                    [(ngModel)]="agendaForm.title"
                    required
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Kategori Fase</label>
                  <input
                    name="agPhase"
                    type="text"
                    [(ngModel)]="agendaForm.phaseCategory"
                    placeholder="Registrasi / Plant Tour"
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Jam Mulai (HH:mm) *</label>
                  <input
                    name="agStart"
                    type="text"
                    [(ngModel)]="agendaForm.startTime"
                    placeholder="08:00"
                    required
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Jam Selesai (HH:mm)</label>
                  <input
                    name="agEnd"
                    type="text"
                    [(ngModel)]="agendaForm.endTime"
                    placeholder="09:00"
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Lokasi</label>
                  <input
                    name="agLocation"
                    type="text"
                    [(ngModel)]="agendaForm.location"
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Deskripsi</label>
                  <input
                    name="agDesc"
                    type="text"
                    [(ngModel)]="agendaForm.description"
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Urutan</label>
                  <input
                    name="agOrder"
                    type="number"
                    min="0"
                    [(ngModel)]="agendaForm.displayOrder"
                    class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                  <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input type="checkbox" name="agPlaceholder" [(ngModel)]="agendaForm.isPlaceholder" class="h-4 w-4" />
                    <span>Tandai sebagai Placeholder</span>
                  </label>
                  <div class="flex gap-2">
                    @if (editingId()) {
                      <button type="button" (click)="resetForms()" class="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-semibold">
                        Batal Edit
                      </button>
                    }
                    <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">
                      Simpan Agenda
                    </button>
                  </div>
                </div>
              </form>

              <div class="space-y-2.5">
                @for (item of agendaItems(); track item.id) {
                  <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="font-mono text-xs font-bold text-slate-700">
                          {{ item.startTime.slice(0, 5) }}–{{ item.endTime?.slice(0, 5) || '--:--' }}
                        </span>
                        <app-status-badge [status]="publishBadge(item.status)" />
                        @if (item.isPlaceholder) {
                          <span class="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">Placeholder</span>
                        }
                      </div>
                      <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                      <p class="text-xs text-slate-500">{{ item.location || '-' }}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <select
                        [ngModel]="item.status"
                        (ngModelChange)="changeAgendaStatus(item.id, $event)"
                        class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold"
                      >
                        @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                      </select>
                      <button type="button" (click)="editAgenda(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                      <button type="button" (click)="deleteAgenda(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                    </div>
                  </div>
                }
              </div>
            </section>
          }

          <!-- 2. FACTORY VISIT ROUTE + STOPS -->
          @case ('route') {
            <section class="space-y-4">
              <form
                (ngSubmit)="saveRoute()"
                class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2"
              >
                <h2 class="text-base font-bold text-slate-900 sm:col-span-2">
                  {{ editingId() ? 'Edit Factory Visit Route' : 'Tambah Factory Visit Route' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Judul Rute *</label>
                  <input name="frTitle" type="text" [(ngModel)]="routeForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Media Peta Rute (dari Media Library)</label>
                  <select name="frMedia" [(ngModel)]="routeForm.mapMediaId" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    <option value="">-- Tanpa Gambar / Placeholder --</option>
                    @for (m of mediaAssets(); track m.id) {
                      <option [value]="m.id">{{ m.originalName }} ({{ m.scopeType }})</option>
                    }
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Deskripsi Rute</label>
                  <textarea name="frDesc" rows="2" [(ngModel)]="routeForm.description" class="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"></textarea>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Catatan Keselamatan (Safety Notice)</label>
                  <input name="frSafety" type="text" [(ngModel)]="routeForm.safetyNotice" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                  <div class="flex flex-wrap gap-4">
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="frVerified" [(ngModel)]="routeForm.isVerified" class="h-4 w-4" />
                      <span>Terverifikasi Resmi ADM (wajib sebelum PUBLISHED)</span>
                    </label>
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="frPlaceholder" [(ngModel)]="routeForm.isPlaceholder" class="h-4 w-4" />
                      <span>Placeholder</span>
                    </label>
                  </div>
                  <div class="flex gap-2">
                    @if (editingId()) {
                      <button type="button" (click)="resetForms()" class="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-semibold">Batal</button>
                    }
                    <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Rute</button>
                  </div>
                </div>
              </form>

              @for (route of routes(); track route.id) {
                <div class="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                  <div class="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <app-status-badge [status]="publishBadge(route.status)" />
                        <span class="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                          {{ route.isVerified ? 'Verified' : 'Belum Verified' }}
                        </span>
                      </div>
                      <h3 class="mt-1 text-base font-bold text-slate-900">{{ route.title }}</h3>
                      <p class="text-xs text-slate-600">{{ route.description || '-' }}</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <select
                        [ngModel]="route.status"
                        (ngModelChange)="changeRouteStatus(route.id, $event)"
                        class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold"
                      >
                        @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                      </select>
                      <button type="button" (click)="editRoute(route)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                      <button type="button" (click)="manageStops(route.id)" class="min-h-[34px] rounded-lg bg-indigo-900 px-2.5 text-xs font-semibold text-white">
                        Titik Stop
                      </button>
                      <button type="button" (click)="deleteRoute(route.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                    </div>
                  </div>

                  <!-- Route Stops Sub-panel -->
                  @if (activeRouteForStops(); as activeRoute) {
                    @if (activeRoute.id === route.id) {
                      <div class="border-t border-slate-200 pt-4 space-y-3">
                        <h4 class="text-xs font-bold uppercase tracking-wide text-slate-600">
                          Titik Perhentian ({{ (activeRoute.stops || []).length }})
                        </h4>
                        <form (ngSubmit)="addStop(route.id)" class="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                          <input name="stopTitle" type="text" [(ngModel)]="stopForm.title" placeholder="Judul stop *" required class="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-2" />
                          <input name="stopDur" type="number" min="1" [(ngModel)]="stopForm.estimatedDurationMinutes" placeholder="Durasi (menit)" class="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs" />
                          <div class="flex gap-1">
                            <input name="stopX" type="text" [(ngModel)]="stopForm.mapCoordX" placeholder="X%" class="min-h-[36px] w-1/2 rounded-lg border border-slate-300 bg-white px-2 text-xs" />
                            <input name="stopY" type="text" [(ngModel)]="stopForm.mapCoordY" placeholder="Y%" class="min-h-[36px] w-1/2 rounded-lg border border-slate-300 bg-white px-2 text-xs" />
                          </div>
                          <input name="stopInstr" type="text" [(ngModel)]="stopForm.visitorInstructions" placeholder="Instruksi pengunjung" class="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-3" />
                          <button type="submit" class="min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white">Tambah Stop</button>
                        </form>

                        @for (stop of activeRoute.stops || []; track stop.id; let idx = $index) {
                          <div class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5 text-xs">
                            <div>
                              <strong>#{{ idx + 1 }} {{ stop.title }}</strong>
                              @if (stop.visitorInstructions) {
                                <p class="text-slate-600">{{ stop.visitorInstructions }}</p>
                              }
                            </div>
                            <div class="flex items-center gap-1">
                              <button type="button" [disabled]="idx === 0" (click)="moveStop(activeRoute, idx, -1)" aria-label="Naikkan urutan" class="rounded border border-slate-200 p-1 disabled:opacity-40">
                                <app-icon name="arrow-up" sizeClass="h-3.5 w-3.5" />
                              </button>
                              <button type="button" [disabled]="idx === (activeRoute.stops || []).length - 1" (click)="moveStop(activeRoute, idx, 1)" aria-label="Turunkan urutan" class="rounded border border-slate-200 p-1 disabled:opacity-40">
                                <app-icon name="arrow-down" sizeClass="h-3.5 w-3.5" />
                              </button>
                              <button type="button" (click)="deleteStop(route.id, stop.id)" class="rounded border border-rose-200 px-2 py-1 font-semibold text-rose-700">Hapus</button>
                            </div>
                          </div>
                        }
                      </div>
                    }
                  }
                </div>
              }
            </section>
          }

          <!-- 3. CHECKLIST -->
          @case ('checklist') {
            <section class="space-y-4">
              <form (ngSubmit)="saveChecklist()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-3">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-3">
                  {{ editingId() ? 'Edit Checklist Persiapan' : 'Tambah Checklist Persiapan' }}
                </h2>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Judul Item *</label>
                  <input name="clTitle" type="text" [(ngModel)]="checklistForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Kategori</label>
                  <select name="clCat" [(ngModel)]="checklistForm.category" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    @for (c of prepCategories; track c) { <option [value]="c">{{ c }}</option> }
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Penjelasan</label>
                  <input name="clExp" type="text" [(ngModel)]="checklistForm.explanation" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Urutan</label>
                  <input name="clOrder" type="number" min="0" [(ngModel)]="checklistForm.displayOrder" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                  <div class="flex gap-4">
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="clMandatory" [(ngModel)]="checklistForm.isMandatory" class="h-4 w-4" />
                      <span>Wajib</span>
                    </label>
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="clPlaceholder" [(ngModel)]="checklistForm.isPlaceholder" class="h-4 w-4" />
                      <span>Placeholder</span>
                    </label>
                  </div>
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Checklist</button>
                </div>
              </form>

              @for (item of checklistItems(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">{{ item.category }}</span>
                      <app-status-badge [status]="publishBadge(item.status)" />
                    </div>
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeChecklistStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editChecklist(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteChecklist(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }

          <!-- 4. PARKING -->
          @case ('parking') {
            <section class="space-y-4">
              <form (ngSubmit)="saveParking()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-2">
                  {{ editingId() ? 'Edit Informasi Parkir' : 'Tambah Informasi Parkir' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Judul Area Parkir *</label>
                  <input name="pkTitle" type="text" [(ngModel)]="parkingForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Gerbang Masuk (Entry Gate)</label>
                  <input name="pkGate" type="text" [(ngModel)]="parkingForm.entryGate" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Media Peta Parkir</label>
                  <select name="pkMedia" [(ngModel)]="parkingForm.mapMediaId" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    <option value="">-- Tanpa Peta --</option>
                    @for (m of mediaAssets(); track m.id) { <option [value]="m.id">{{ m.originalName }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Panduan Kedatangan</label>
                  <input name="pkGuide" type="text" [(ngModel)]="parkingForm.arrivalGuidance" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Deskripsi / Catatan</label>
                  <textarea name="pkDesc" rows="2" [(ngModel)]="parkingForm.description" class="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"></textarea>
                </div>
                <div class="flex items-center justify-between sm:col-span-2">
                  <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input type="checkbox" name="pkPlaceholder" [(ngModel)]="parkingForm.isPlaceholder" class="h-4 w-4" />
                    <span>Placeholder (Menunggu konfirmasi resmi)</span>
                  </label>
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Parkir</button>
                </div>
              </form>

              @for (item of parkingItems(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <app-status-badge [status]="publishBadge(item.status)" />
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                    <p class="text-xs text-slate-500">{{ item.entryGate || '-' }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeParkingStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editParking(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteParking(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }

          <!-- 5. ACTIVITIES -->
          @case ('activities') {
            <section class="space-y-4">
              <form (ngSubmit)="saveActivity()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-2">
                  {{ editingId() ? 'Edit Aktivitas' : 'Tambah Aktivitas Keluarga' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Judul Aktivitas *</label>
                  <input name="actTitle" type="text" [(ngModel)]="activityForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Target Peserta</label>
                  <input name="actTarget" type="text" [(ngModel)]="activityForm.targetAudience" placeholder="Anak & Keluarga" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Jadwal</label>
                  <input name="actSched" type="text" [(ngModel)]="activityForm.scheduleText" placeholder="09:00 - 11:30 WIB" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Lokasi</label>
                  <input name="actLoc" type="text" [(ngModel)]="activityForm.location" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Gambar Media</label>
                  <select name="actImg" [(ngModel)]="activityForm.imageMediaId" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    <option value="">-- Tanpa Gambar --</option>
                    @for (m of mediaAssets(); track m.id) { <option [value]="m.id">{{ m.originalName }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Deskripsi</label>
                  <input name="actDesc" type="text" [(ngModel)]="activityForm.description" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="flex justify-end sm:col-span-2">
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Aktivitas</button>
                </div>
              </form>

              @for (item of activityItems(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <app-status-badge [status]="publishBadge(item.status)" />
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                    <p class="text-xs text-slate-500">{{ item.scheduleText || '-' }} • {{ item.location || '-' }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeActivityStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editActivity(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteActivity(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }

          <!-- 6. VENUE INFO PAGES -->
          @case ('information') {
            <section class="space-y-4">
              <form (ngSubmit)="saveInfoPage()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-3">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-3">
                  {{ editingId() ? 'Edit Halaman Informasi' : 'Tambah Halaman Informasi & FAQ' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Slug *</label>
                  <input name="infSlug" type="text" [(ngModel)]="infoForm.slug" placeholder="dress-code-guide" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Kategori</label>
                  <select name="infCat" [(ngModel)]="infoForm.category" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    @for (c of infoCategories; track c) { <option [value]="c">{{ c }}</option> }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Judul *</label>
                  <input name="infTitle" type="text" [(ngModel)]="infoForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-xs font-semibold text-slate-700">Isi Informasi *</label>
                  <textarea name="infBody" rows="3" [(ngModel)]="infoForm.bodyMarkdown" required class="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"></textarea>
                </div>
                <div class="flex items-center justify-between sm:col-span-3">
                  <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input type="checkbox" name="infPlaceholder" [(ngModel)]="infoForm.isPlaceholder" class="h-4 w-4" />
                    <span>Placeholder</span>
                  </label>
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Informasi</button>
                </div>
              </form>

              @for (item of infoPages(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="rounded bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800">{{ item.category }}</span>
                      <app-status-badge [status]="publishBadge(item.status)" />
                    </div>
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeInfoStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editInfoPage(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteInfoPage(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }

          <!-- 7. EMERGENCY CONTACTS -->
          @case ('emergency') {
            <section class="space-y-4">
              <form (ngSubmit)="saveEmergencyContact()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-3">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-3">
                  {{ editingId() ? 'Edit Kontak Darurat' : 'Tambah Kontak Darurat / Resmi' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Label Posko / PIC *</label>
                  <input name="ecLabel" type="text" [(ngModel)]="emergencyForm.label" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Tipe Kontak</label>
                  <select name="ecType" [(ngModel)]="emergencyForm.contactType" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    <option value="EMERGENCY">EMERGENCY</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Nomor Telepon *</label>
                  <input name="ecPhone" type="text" [(ngModel)]="emergencyForm.phoneNumber" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-xs font-semibold text-slate-700">Instruksi Penggunaan</label>
                  <input name="ecInstr" type="text" [(ngModel)]="emergencyForm.instructions" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                  <div class="flex gap-4">
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="ecVerified" [(ngModel)]="emergencyForm.isVerified" class="h-4 w-4" />
                      <span>Nomor Terverifikasi Resmi (wajib sebelum PUBLISHED)</span>
                    </label>
                    <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input type="checkbox" name="ecPlaceholder" [(ngModel)]="emergencyForm.isPlaceholder" class="h-4 w-4" />
                      <span>Placeholder</span>
                    </label>
                  </div>
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Kontak</button>
                </div>
              </form>

              @for (item of emergencyContacts(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">{{ item.contactType }}</span>
                      <app-status-badge [status]="publishBadge(item.status)" />
                      <span class="text-[11px] font-semibold text-slate-600">
                        {{ item.isVerified ? 'Verified' : 'Belum Verified' }}
                      </span>
                    </div>
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.label }} — {{ item.phoneNumber }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeEmergencyStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editEmergencyContact(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteEmergencyContact(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }

          <!-- 8. ANNOUNCEMENTS -->
          @case ('announcements') {
            <section class="space-y-4">
              <form (ngSubmit)="saveAnnouncement()" class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2">
                <h2 class="text-base font-bold text-slate-900 sm:col-span-2">
                  {{ editingId() ? 'Edit Pengumuman' : 'Buat Pengumuman Baru' }}
                </h2>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Judul Pengumuman *</label>
                  <input name="annTitle" type="text" [(ngModel)]="announcementForm.title" required class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700">Prioritas</label>
                  <select name="annPriority" [(ngModel)]="announcementForm.priority" class="mt-1 min-h-[38px] w-full rounded-lg border border-slate-300 px-3 text-xs">
                    <option value="NORMAL">NORMAL</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-700">Isi Pesan *</label>
                  <textarea name="annMessage" rows="3" [(ngModel)]="announcementForm.message" required class="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"></textarea>
                </div>
                <div class="flex items-center justify-between sm:col-span-2">
                  <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input type="checkbox" name="annPinned" [(ngModel)]="announcementForm.isPinned" class="h-4 w-4" />
                    <span>Sematkan Pengumuman (Pinned)</span>
                  </label>
                  <button type="submit" [disabled]="saving()" class="min-h-[38px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white">Simpan Pengumuman</button>
                </div>
              </form>

              @for (item of announcementItems(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">{{ item.priority }}</span>
                      <app-status-badge [status]="publishBadge(item.status)" />
                    </div>
                    <p class="mt-1 text-sm font-bold text-slate-900">{{ item.title }}</p>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <select [ngModel]="item.status" (ngModelChange)="changeAnnouncementStatus(item.id, $event)" class="min-h-[34px] rounded-lg border border-slate-200 px-2 text-xs font-semibold">
                      @for (st of statusOptions; track st) { <option [value]="st">{{ st }}</option> }
                    </select>
                    <button type="button" (click)="editAnnouncement(item)" class="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-xs font-semibold">Edit</button>
                    <button type="button" (click)="deleteAnnouncement(item.id)" class="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700">Hapus</button>
                  </div>
                </div>
              }
            </section>
          }
        }
      }
    </div>
  `,
})
export class AdminContentComponent implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  readonly scopeType = input<string | undefined>(undefined);
  readonly batchId = input<string | undefined>(undefined);
  readonly subBatchId = input<string | undefined>(undefined);
  readonly section = input<string | undefined>(undefined);

  protected readonly sections = CONTENT_SECTIONS;
  protected readonly activeSection = signal<ContentSection>('agenda');
  protected readonly selectedScope = signal<ContentScope>(ContentScope.BATCH);
  protected readonly selectedBatchId = signal<string>('');
  protected readonly selectedSubBatchId = signal<string>('');

  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);
  protected readonly mediaAssets = signal<AdminMediaAsset[]>([]);

  protected readonly agendaItems = signal<AdminAgendaItem[]>([]);
  protected readonly routes = signal<AdminFactoryRoute[]>([]);
  protected readonly activeRouteForStops = signal<AdminFactoryRoute | null>(null);
  protected readonly checklistItems = signal<AdminPreparationItem[]>([]);
  protected readonly parkingItems = signal<AdminParkingInfo[]>([]);
  protected readonly activityItems = signal<AdminActivity[]>([]);
  protected readonly infoPages = signal<AdminInformationPage[]>([]);
  protected readonly emergencyContacts = signal<AdminEmergencyContact[]>([]);
  protected readonly announcementItems = signal<AdminAnnouncement[]>([]);

  protected readonly saving = signal<boolean>(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly filteredSubBatches = computed(() =>
    this.subBatches().filter((s) => s.batchId === this.selectedBatchId()),
  );

  protected readonly scopeReady = computed(() => {
    const scope = this.selectedScope();
    if (scope === ContentScope.GLOBAL) return true;
    if (scope === ContentScope.BATCH) return Boolean(this.selectedBatchId());
    return Boolean(this.selectedBatchId() && this.selectedSubBatchId());
  });

  protected readonly statusOptions = [
    PublishStatus.DRAFT,
    PublishStatus.PUBLISHED,
    PublishStatus.ARCHIVED,
  ];
  protected readonly prepCategories: PreparationCategory[] = [
    'DOCUMENTS',
    'DRESS_CODE',
    'ARRIVAL',
    'PERSONAL_ITEMS',
    'OTHER',
  ];
  protected readonly infoCategories: InformationCategory[] = [
    'OVERVIEW',
    'VISITOR_RULES',
    'DRESS_CODE',
    'ACCESSIBILITY',
    'FOOD_BEVERAGE',
    'FACILITIES',
    'FAQ',
    'CONTACT',
  ];
  protected readonly publishBadge = publishStatusBadge;

  protected agendaForm = {
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    location: '',
    phaseCategory: '',
    displayOrder: 0,
    isPlaceholder: false,
  };
  protected routeForm = {
    title: '',
    description: '',
    mapMediaId: '',
    safetyNotice: '',
    isVerified: false,
    isPlaceholder: false,
    displayOrder: 0,
  };
  protected stopForm = {
    title: '',
    visitorInstructions: '',
    estimatedDurationMinutes: null as number | null,
    mapCoordX: '',
    mapCoordY: '',
  };
  protected checklistForm = {
    title: '',
    explanation: '',
    category: 'DOCUMENTS' as PreparationCategory,
    isMandatory: false,
    isPlaceholder: false,
    displayOrder: 0,
  };
  protected parkingForm = {
    title: '',
    entryGate: '',
    arrivalGuidance: '',
    description: '',
    mapMediaId: '',
    isPlaceholder: false,
    displayOrder: 0,
  };
  protected activityForm = {
    title: '',
    targetAudience: '',
    scheduleText: '',
    location: '',
    imageMediaId: '',
    description: '',
    displayOrder: 0,
  };
  protected infoForm = {
    slug: '',
    category: 'OVERVIEW' as InformationCategory,
    title: '',
    bodyMarkdown: '',
    isPlaceholder: false,
    displayOrder: 0,
  };
  protected emergencyForm = {
    label: '',
    contactType: 'EMERGENCY' as EmergencyContactType,
    phoneNumber: '',
    instructions: '',
    isVerified: false,
    isPlaceholder: false,
    displayOrder: 0,
  };
  protected announcementForm = {
    title: '',
    message: '',
    priority: 'NORMAL' as AnnouncementPriority,
    isPinned: false,
  };

  ngOnInit(): void {
    const reqScope = this.scopeType();
    if (
      reqScope === ContentScope.GLOBAL ||
      reqScope === ContentScope.BATCH ||
      reqScope === ContentScope.SUB_BATCH
    ) {
      this.selectedScope.set(reqScope);
    } else if (this.authService.isSuperAdmin()) {
      this.selectedScope.set(ContentScope.GLOBAL);
    }
    if (this.batchId()) this.selectedBatchId.set(this.batchId()!);
    if (this.subBatchId()) this.selectedSubBatchId.set(this.subBatchId()!);
    const reqSection = this.section();
    if (reqSection && CONTENT_SECTIONS.some((s) => s.id === reqSection)) {
      this.activeSection.set(reqSection as ContentSection);
    }

    forkJoin({
      batches: this.adminApi.listBatches({ limit: 100 }),
      subBatches: this.adminApi.listSubBatches({ limit: 100 }),
      media: this.adminApi.listMedia({ limit: 100 }),
    }).subscribe({
      next: ({ batches, subBatches, media }) => {
        this.batches.set(batches.items);
        this.subBatches.set(subBatches.items);
        this.mediaAssets.set(media.items);
        if (!this.selectedBatchId() && batches.items[0]) {
          this.selectedBatchId.set(batches.items[0].id);
        }
        if (this.scopeReady()) {
          this.loadSectionData();
        }
      },
    });
  }

  onScopeChange(scope: ContentScope): void {
    this.selectedScope.set(scope);
    this.resetForms();
    if (this.scopeReady()) this.loadSectionData();
  }

  onBatchChange(bId: string): void {
    this.selectedBatchId.set(bId);
    this.selectedSubBatchId.set('');
    this.resetForms();
    if (this.scopeReady()) this.loadSectionData();
  }

  onSubBatchChange(sbId: string): void {
    this.selectedSubBatchId.set(sbId);
    this.resetForms();
    if (this.scopeReady()) this.loadSectionData();
  }

  selectSection(sec: ContentSection): void {
    this.activeSection.set(sec);
    this.resetForms();
    if (this.scopeReady()) this.loadSectionData();
  }

  resetForms(): void {
    this.editingId.set(null);
    this.agendaForm = {
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      location: '',
      phaseCategory: '',
      displayOrder: 0,
      isPlaceholder: false,
    };
    this.routeForm = {
      title: '',
      description: '',
      mapMediaId: '',
      safetyNotice: '',
      isVerified: false,
      isPlaceholder: false,
      displayOrder: 0,
    };
    this.checklistForm = {
      title: '',
      explanation: '',
      category: 'DOCUMENTS',
      isMandatory: false,
      isPlaceholder: false,
      displayOrder: 0,
    };
    this.parkingForm = {
      title: '',
      entryGate: '',
      arrivalGuidance: '',
      description: '',
      mapMediaId: '',
      isPlaceholder: false,
      displayOrder: 0,
    };
    this.activityForm = {
      title: '',
      targetAudience: '',
      scheduleText: '',
      location: '',
      imageMediaId: '',
      description: '',
      displayOrder: 0,
    };
    this.infoForm = {
      slug: '',
      category: 'OVERVIEW',
      title: '',
      bodyMarkdown: '',
      isPlaceholder: false,
      displayOrder: 0,
    };
    this.emergencyForm = {
      label: '',
      contactType: 'EMERGENCY',
      phoneNumber: '',
      instructions: '',
      isVerified: false,
      isPlaceholder: false,
      displayOrder: 0,
    };
    this.announcementForm = {
      title: '',
      message: '',
      priority: 'NORMAL',
      isPinned: false,
    };
  }

  private scopeQuery(): ScopedContentQuery {
    const scopeType = this.selectedScope();
    return {
      limit: 100,
      scopeType,
      ...(scopeType !== ContentScope.GLOBAL && this.selectedBatchId()
        ? { batchId: this.selectedBatchId() }
        : {}),
      ...(scopeType === ContentScope.SUB_BATCH && this.selectedSubBatchId()
        ? { subBatchId: this.selectedSubBatchId() }
        : {}),
    };
  }

  private scopePayload() {
    const scopeType = this.selectedScope();
    return {
      scopeType,
      batchId: scopeType === ContentScope.GLOBAL ? null : this.selectedBatchId(),
      subBatchId:
        scopeType === ContentScope.SUB_BATCH ? this.selectedSubBatchId() : null,
    };
  }

  loadSectionData(): void {
    const q = this.scopeQuery();
    this.errorMessage.set(null);

    switch (this.activeSection()) {
      case 'agenda':
        this.adminApi.listAgenda(q).subscribe({
          next: (r) => this.agendaItems.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'route':
        this.adminApi.listFactoryRoutes(q).subscribe({
          next: (r) => this.routes.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'checklist':
        this.adminApi.listChecklists(q).subscribe({
          next: (r) => this.checklistItems.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'parking':
        this.adminApi.listParking(q).subscribe({
          next: (r) => this.parkingItems.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'activities':
        this.adminApi.listActivities(q).subscribe({
          next: (r) => this.activityItems.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'information':
        this.adminApi.listInformationPages(q).subscribe({
          next: (r) => this.infoPages.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'emergency':
        this.adminApi.listEmergencyContacts(q).subscribe({
          next: (r) => this.emergencyContacts.set(r.items),
          error: (e) => this.handleErr(e),
        });
        break;
      case 'announcements':
        this.adminApi
          .listAnnouncements({
            limit: 100,
            scopeType: q.scopeType as unknown as AnnouncementScope,
            batchId: q.batchId,
            subBatchId: q.subBatchId,
          })
          .subscribe({
            next: (r) => this.announcementItems.set(r.items),
            error: (e) => this.handleErr(e),
          });
        break;
    }
  }

  // ---- Agenda ----
  saveAgenda(): void {
    const updateBody = {
      title: this.agendaForm.title.trim(),
      description: nullIfBlank(this.agendaForm.description),
      startTime: this.agendaForm.startTime.trim(),
      endTime: nullIfBlank(this.agendaForm.endTime),
      location: nullIfBlank(this.agendaForm.location),
      phaseCategory: nullIfBlank(this.agendaForm.phaseCategory),
      displayOrder: Number(this.agendaForm.displayOrder ?? 0),
      isPlaceholder: this.agendaForm.isPlaceholder,
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateAgenda(id, updateBody)
      : this.adminApi.createAgenda({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Agenda berhasil disimpan.');
  }

  editAgenda(item: AdminAgendaItem): void {
    this.editingId.set(item.id);
    this.agendaForm = {
      title: item.title,
      description: item.description ?? '',
      startTime: item.startTime.slice(0, 5),
      endTime: item.endTime ? item.endTime.slice(0, 5) : '',
      location: item.location ?? '',
      phaseCategory: item.phaseCategory ?? '',
      displayOrder: item.displayOrder,
      isPlaceholder: item.isPlaceholder,
    };
  }

  changeAgendaStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateAgendaStatus(id, st), `Status agenda: ${st}`);
  }

  deleteAgenda(id: string): void {
    this.runSave(this.adminApi.deleteAgenda(id), 'Agenda dihapus.');
  }

  // ---- Factory Route & Stops ----
  saveRoute(): void {
    const updateBody = {
      title: this.routeForm.title.trim(),
      description: nullIfBlank(this.routeForm.description),
      mapMediaId: nullIfBlank(this.routeForm.mapMediaId),
      safetyNotice: nullIfBlank(this.routeForm.safetyNotice),
      isVerified: this.routeForm.isVerified,
      isPlaceholder: this.routeForm.isPlaceholder,
      displayOrder: Number(this.routeForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateFactoryRoute(id, updateBody)
      : this.adminApi.createFactoryRoute({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Factory Route berhasil disimpan.');
  }

  editRoute(r: AdminFactoryRoute): void {
    this.editingId.set(r.id);
    this.routeForm = {
      title: r.title,
      description: r.description ?? '',
      mapMediaId: r.mapMediaId ?? '',
      safetyNotice: r.safetyNotice ?? '',
      isVerified: r.isVerified,
      isPlaceholder: r.isPlaceholder,
      displayOrder: r.displayOrder,
    };
  }

  changeRouteStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateFactoryRouteStatus(id, st), `Status rute: ${st}`);
  }

  deleteRoute(id: string): void {
    this.runSave(this.adminApi.deleteFactoryRoute(id), 'Factory Route dihapus.');
  }

  manageStops(routeId: string): void {
    if (this.activeRouteForStops()?.id === routeId) {
      this.activeRouteForStops.set(null);
      return;
    }
    this.adminApi.getFactoryRoute(routeId).subscribe({
      next: (r) => this.activeRouteForStops.set(r),
      error: (e) => this.handleErr(e),
    });
  }

  addStop(routeId: string): void {
    this.adminApi
      .addFactoryRouteStop(routeId, {
        title: this.stopForm.title.trim(),
        visitorInstructions: nullIfBlank(this.stopForm.visitorInstructions),
        estimatedDurationMinutes: this.stopForm.estimatedDurationMinutes
          ? Number(this.stopForm.estimatedDurationMinutes)
          : null,
        mapCoordX: nullIfBlank(this.stopForm.mapCoordX),
        mapCoordY: nullIfBlank(this.stopForm.mapCoordY),
      })
      .subscribe({
        next: () => {
          this.stopForm = {
            title: '',
            visitorInstructions: '',
            estimatedDurationMinutes: null,
            mapCoordX: '',
            mapCoordY: '',
          };
          this.adminApi.getFactoryRoute(routeId).subscribe((r) =>
            this.activeRouteForStops.set(r),
          );
        },
        error: (e) => this.handleErr(e),
      });
  }

  moveStop(route: AdminFactoryRoute, index: number, delta: number): void {
    const stops = [...(route.stops ?? [])];
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= stops.length) return;
    [stops[index], stops[targetIdx]] = [stops[targetIdx], stops[index]];
    this.adminApi
      .reorderFactoryRouteStops(
        route.id,
        stops.map((s) => s.id),
      )
      .subscribe({
        next: () =>
          this.adminApi.getFactoryRoute(route.id).subscribe((r) =>
            this.activeRouteForStops.set(r),
          ),
        error: (e) => this.handleErr(e),
      });
  }

  deleteStop(routeId: string, stopId: string): void {
    this.adminApi.deleteFactoryRouteStop(routeId, stopId).subscribe({
      next: () =>
        this.adminApi.getFactoryRoute(routeId).subscribe((r) =>
          this.activeRouteForStops.set(r),
        ),
      error: (e) => this.handleErr(e),
    });
  }

  // ---- Checklist ----
  saveChecklist(): void {
    const updateBody = {
      title: this.checklistForm.title.trim(),
      explanation: nullIfBlank(this.checklistForm.explanation),
      category: this.checklistForm.category,
      isMandatory: this.checklistForm.isMandatory,
      isPlaceholder: this.checklistForm.isPlaceholder,
      displayOrder: Number(this.checklistForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateChecklist(id, updateBody)
      : this.adminApi.createChecklist({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Checklist berhasil disimpan.');
  }

  editChecklist(item: AdminPreparationItem): void {
    this.editingId.set(item.id);
    this.checklistForm = {
      title: item.title,
      explanation: item.explanation ?? '',
      category: item.category,
      isMandatory: item.isMandatory,
      isPlaceholder: item.isPlaceholder,
      displayOrder: item.displayOrder,
    };
  }

  changeChecklistStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateChecklistStatus(id, st), `Status checklist: ${st}`);
  }

  deleteChecklist(id: string): void {
    this.runSave(this.adminApi.deleteChecklist(id), 'Checklist dihapus.');
  }

  // ---- Parking ----
  saveParking(): void {
    const updateBody = {
      title: this.parkingForm.title.trim(),
      entryGate: nullIfBlank(this.parkingForm.entryGate),
      arrivalGuidance: nullIfBlank(this.parkingForm.arrivalGuidance),
      description: nullIfBlank(this.parkingForm.description),
      mapMediaId: nullIfBlank(this.parkingForm.mapMediaId),
      isPlaceholder: this.parkingForm.isPlaceholder,
      displayOrder: Number(this.parkingForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateParking(id, updateBody)
      : this.adminApi.createParking({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Informasi parkir berhasil disimpan.');
  }

  editParking(item: AdminParkingInfo): void {
    this.editingId.set(item.id);
    this.parkingForm = {
      title: item.title,
      entryGate: item.entryGate ?? '',
      arrivalGuidance: item.arrivalGuidance ?? '',
      description: item.description ?? '',
      mapMediaId: item.mapMediaId ?? '',
      isPlaceholder: item.isPlaceholder,
      displayOrder: item.displayOrder,
    };
  }

  changeParkingStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateParkingStatus(id, st), `Status parkir: ${st}`);
  }

  deleteParking(id: string): void {
    this.runSave(this.adminApi.deleteParking(id), 'Informasi parkir dihapus.');
  }

  // ---- Activities ----
  saveActivity(): void {
    const updateBody = {
      title: this.activityForm.title.trim(),
      targetAudience: nullIfBlank(this.activityForm.targetAudience),
      scheduleText: nullIfBlank(this.activityForm.scheduleText),
      location: nullIfBlank(this.activityForm.location),
      imageMediaId: nullIfBlank(this.activityForm.imageMediaId),
      description: nullIfBlank(this.activityForm.description),
      displayOrder: Number(this.activityForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateActivity(id, updateBody)
      : this.adminApi.createActivity({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Aktivitas berhasil disimpan.');
  }

  editActivity(item: AdminActivity): void {
    this.editingId.set(item.id);
    this.activityForm = {
      title: item.title,
      targetAudience: item.targetAudience ?? '',
      scheduleText: item.scheduleText ?? '',
      location: item.location ?? '',
      imageMediaId: item.imageMediaId ?? '',
      description: item.description ?? '',
      displayOrder: item.displayOrder,
    };
  }

  changeActivityStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateActivityStatus(id, st), `Status aktivitas: ${st}`);
  }

  deleteActivity(id: string): void {
    this.runSave(this.adminApi.deleteActivity(id), 'Aktivitas dihapus.');
  }

  // ---- Venue Information ----
  saveInfoPage(): void {
    const updateBody = {
      slug: this.infoForm.slug.trim(),
      category: this.infoForm.category,
      title: this.infoForm.title.trim(),
      bodyMarkdown: this.infoForm.bodyMarkdown.trim(),
      isPlaceholder: this.infoForm.isPlaceholder,
      displayOrder: Number(this.infoForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateInformationPage(id, updateBody)
      : this.adminApi.createInformationPage({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Informasi venue berhasil disimpan.');
  }

  editInfoPage(item: AdminInformationPage): void {
    this.editingId.set(item.id);
    this.infoForm = {
      slug: item.slug,
      category: item.category,
      title: item.title,
      bodyMarkdown: item.bodyMarkdown,
      isPlaceholder: item.isPlaceholder,
      displayOrder: item.displayOrder,
    };
  }

  changeInfoStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateInformationPageStatus(id, st), `Status info: ${st}`);
  }

  deleteInfoPage(id: string): void {
    this.runSave(this.adminApi.deleteInformationPage(id), 'Informasi dihapus.');
  }

  // ---- Emergency Contacts ----
  saveEmergencyContact(): void {
    const updateBody = {
      label: this.emergencyForm.label.trim(),
      contactType: this.emergencyForm.contactType,
      phoneNumber: this.emergencyForm.phoneNumber.trim(),
      instructions: nullIfBlank(this.emergencyForm.instructions),
      isVerified: this.emergencyForm.isVerified,
      isPlaceholder: this.emergencyForm.isPlaceholder,
      displayOrder: Number(this.emergencyForm.displayOrder ?? 0),
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateEmergencyContact(id, updateBody)
      : this.adminApi.createEmergencyContact({ ...this.scopePayload(), ...updateBody });
    this.runSave(obs$, 'Kontak darurat berhasil disimpan.');
  }

  editEmergencyContact(item: AdminEmergencyContact): void {
    this.editingId.set(item.id);
    this.emergencyForm = {
      label: item.label,
      contactType: item.contactType,
      phoneNumber: item.phoneNumber,
      instructions: item.instructions ?? '',
      isVerified: item.isVerified,
      isPlaceholder: item.isPlaceholder,
      displayOrder: item.displayOrder,
    };
  }

  changeEmergencyStatus(id: string, st: PublishStatus): void {
    this.runSave(
      this.adminApi.updateEmergencyContactStatus(id, st),
      `Status kontak darurat: ${st}`,
    );
  }

  deleteEmergencyContact(id: string): void {
    this.runSave(this.adminApi.deleteEmergencyContact(id), 'Kontak darurat dihapus.');
  }

  // ---- Announcements ----
  saveAnnouncement(): void {
    const scope = this.scopePayload();
    const updateBody = {
      title: this.announcementForm.title.trim(),
      message: this.announcementForm.message.trim(),
      priority: this.announcementForm.priority,
      isPinned: this.announcementForm.isPinned,
    };
    const id = this.editingId();
    const obs$ = id
      ? this.adminApi.updateAnnouncement(id, updateBody)
      : this.adminApi.createAnnouncement({
          scopeType: scope.scopeType as unknown as AnnouncementScope,
          batchId: scope.batchId,
          subBatchId: scope.subBatchId,
          ...updateBody,
        });
    this.runSave(obs$, 'Pengumuman berhasil disimpan.');
  }

  editAnnouncement(item: AdminAnnouncement): void {
    this.editingId.set(item.id);
    this.announcementForm = {
      title: item.title,
      message: item.message,
      priority: item.priority,
      isPinned: item.isPinned,
    };
  }

  changeAnnouncementStatus(id: string, st: PublishStatus): void {
    this.runSave(this.adminApi.updateAnnouncementStatus(id, st), `Status pengumuman: ${st}`);
  }

  deleteAnnouncement(id: string): void {
    this.runSave(this.adminApi.deleteAnnouncement(id), 'Pengumuman dihapus.');
  }

  private runSave(obs$: import('rxjs').Observable<unknown>, successMsg: string): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    obs$.subscribe({
      next: () => {
        this.saving.set(false);
        this.feedbackMessage.set(successMsg);
        this.resetForms();
        this.loadSectionData();
      },
      error: (err) => {
        this.saving.set(false);
        this.handleErr(err);
      },
    });
  }

  private handleErr(err: unknown): void {
    this.errorMessage.set(formatApiErrorMessage(err, 'Terjadi kesalahan operasi konten.'));
  }
}
