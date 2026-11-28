import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  ActivityView,
  AgendaItemView,
  InformationPageView,
  PreparationItemView,
  PublicAnnouncement,
  PublicEmergencyContactsResponse,
  PublicFactoryRouteResponse,
  PublicParkingResponse,
  PublicSubBatchSummary,
  ScopedResolution,
} from '../../core/models/public.models';
import {
  PublicApiService,
  formatApiErrorMessage,
} from '../../core/services/public-api.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { PlaceholderNoticeComponent } from '../../shared/components/placeholder-notice/placeholder-notice.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import {
  INFORMATION_CATEGORY_LABELS,
  PREPARATION_CATEGORY_LABELS,
  PRIORITY_BADGE_MAP,
  SUB_BATCH_TABS,
  SubBatchTabId,
  formatDateId,
  formatTimeRange,
  formatTimeShort,
} from '../shared/public-format';

function emptyScoped<T>(subBatchId: string, batchId: string): ScopedResolution<T> {
  return {
    subBatchId,
    batchId,
    resolvedFrom: null,
    isInherited: false,
    isOverridden: false,
    items: [],
  };
}

@Component({
  selector: 'app-sub-batch-detail',
  standalone: true,
  imports: [
    RouterLink,
    AppIconComponent,
    StatusBadgeComponent,
    PlaceholderNoticeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="space-y-5">
      @if (subBatch(); as sub) {
        <div class="flex flex-wrap items-center justify-between gap-2">
          <a
            [routerLink]="['/batches', sub.batchId]"
            class="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-700 no-underline hover:text-slate-950"
          >
            <app-icon name="arrow-left" sizeClass="h-4 w-4" />
            <span>{{ sub.batchName }}</span>
          </a>
          <a
            routerLink="/batches"
            class="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-slate-600 no-underline hover:text-slate-900"
          >
            <span>All Batches</span>
            <app-icon name="chevron-right" sizeClass="h-4 w-4" />
          </a>
        </div>
      } @else {
        <a
          routerLink="/batches"
          class="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-slate-700 no-underline hover:text-slate-950"
        >
          <app-icon name="arrow-left" sizeClass="h-4 w-4" />
          <span>Kembali ke All Batches</span>
        </a>
      }

      @if (loading()) {
        <div class="space-y-4" aria-busy="true">
          <div class="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
          <div class="h-12 animate-pulse rounded-xl bg-slate-200"></div>
          <div class="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
        </div>
      } @else if (errorMessage()) {
        <div class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <p class="font-semibold">Gagal memuat detail Sub-batch</p>
          <p class="mt-1">{{ errorMessage() }}</p>
          <button
            type="button"
            (click)="reload()"
            class="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-900 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            <app-icon name="refresh" sizeClass="h-4 w-4" />
            <span>Muat Ulang</span>
          </button>
        </div>
      } @else if (subBatch(); as sub) {
        <!-- Sub-batch Summary Header -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
              {{ sub.batchCode }} • {{ sub.code }}
            </span>
            @if (sub.isActive) {
              <app-status-badge status="Active" />
            }
            <app-status-badge status="Published" />
          </div>

          <h1 class="mt-3 text-2xl font-bold text-slate-900">{{ sub.name }}</h1>

          <div class="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-3">
            <div class="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <app-icon name="calendar" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
              <span>{{ formatDateId(sub.eventDate) }}</span>
            </div>
            <div class="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <app-icon name="clock" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
              <span>{{ formatTimeRange(sub.startTime, sub.endTime) }}</span>
            </div>
            <div class="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <app-icon name="map-pin" sizeClass="h-4 w-4 shrink-0 text-slate-500" />
              <span>{{ sub.venue || 'Lokasi menunggu konfirmasi' }}</span>
            </div>
          </div>

          @if (sub.eventConcept) {
            <div class="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5">
              <p class="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                Konsep Acara Sub-batch
              </p>
              <p class="mt-1 text-sm text-slate-800">{{ sub.eventConcept }}</p>
            </div>
          }

          @if (sub.description) {
            <p class="mt-3 text-sm leading-relaxed text-slate-700">{{ sub.description }}</p>
          }
        </section>

        <!-- Scrollable Mobile-First Tabs -->
        <nav aria-label="Navigasi konten Sub-batch" class="-mx-4 overflow-x-auto px-4">
          <div class="inline-flex min-w-full gap-2 pb-1">
            @for (tabItem of tabs; track tabItem.id) {
              <button
                type="button"
                (click)="selectTab(tabItem.id)"
                [attr.aria-selected]="activeTab() === tabItem.id"
                [class]="
                  activeTab() === tabItem.id
                    ? 'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs'
                    : 'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100'
                "
              >
                <span>{{ tabItem.label }}</span>
              </button>
            }
          </div>
        </nav>

        <!-- Tab Panels -->
        @switch (activeTab()) {
          <!-- 1. AGENDA -->
          @case ('agenda') {
            <section class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">Agenda</h2>
                  @if (agenda()?.isInherited && agenda()?.resolvedFrom) {
                    <p class="text-xs text-slate-500">
                      Menampilkan rundown default tingkat {{ agenda()?.resolvedFrom }} untuk Sub-batch ini.
                    </p>
                  }
                </div>
                <div class="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    (click)="agendaView.set('timeline')"
                    [class]="
                      agendaView() === 'timeline'
                        ? 'min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white'
                        : 'min-h-[36px] rounded-lg px-3 text-xs font-semibold text-slate-600'
                    "
                  >
                    Timeline
                  </button>
                  <button
                    type="button"
                    (click)="agendaView.set('compact')"
                    [class]="
                      agendaView() === 'compact'
                        ? 'min-h-[36px] rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white'
                        : 'min-h-[36px] rounded-lg px-3 text-xs font-semibold text-slate-600'
                    "
                  >
                    Compact
                  </button>
                </div>
              </div>

              @if ((agenda()?.items ?? []).length === 0) {
                <app-empty-state
                  title="Agenda belum dipublikasikan"
                  message="Rundown acara untuk Sub-batch ini akan ditampilkan setelah dipublikasikan panitia."
                  icon="clock"
                />
              } @else if (agendaView() === 'timeline') {
                <ol class="space-y-3 border-l-2 border-slate-200 pl-4">
                  @for (item of agenda()!.items; track item.id) {
                    <li class="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                      <span
                        aria-hidden="true"
                        class="absolute top-5 -left-[23px] h-3 w-3 rounded-full border-2 border-white bg-slate-900"
                      ></span>
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                          <app-icon name="clock" sizeClass="h-3.5 w-3.5" />
                          <span>{{ formatTimeShort(item.startTime) }} – {{ formatTimeShort(item.endTime) }} WIB</span>
                        </span>
                        @if (item.phaseCategory) {
                          <span class="rounded-full border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                            {{ item.phaseCategory }}
                          </span>
                        }
                      </div>
                      <h3 class="mt-2 text-base font-bold text-slate-900">{{ item.title }}</h3>
                      @if (item.location) {
                        <p class="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <app-icon name="map-pin" sizeClass="h-3.5 w-3.5 shrink-0" />
                          <span>{{ item.location }}</span>
                        </p>
                      }
                      @if (item.description) {
                        <p class="mt-2 text-sm text-slate-700">{{ item.description }}</p>
                      }
                      @if (item.isPlaceholder) {
                        <p class="mt-2 text-xs font-semibold text-amber-800">
                          [Menunggu konfirmasi panitia]
                        </p>
                      }
                    </li>
                  }
                </ol>
              } @else {
                <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
                  @for (item of agenda()!.items; track item.id) {
                    <div class="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <div class="flex items-center gap-3">
                        <span class="w-28 shrink-0 text-xs font-bold text-slate-900">
                          {{ formatTimeShort(item.startTime) }} – {{ formatTimeShort(item.endTime) }}
                        </span>
                        <div>
                          <p class="text-sm font-semibold text-slate-900">{{ item.title }}</p>
                          @if (item.location) {
                            <p class="text-xs text-slate-500">{{ item.location }}</p>
                          }
                        </div>
                      </div>
                      @if (item.phaseCategory) {
                        <span class="self-start rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 sm:self-auto">
                          {{ item.phaseCategory }}
                        </span>
                      }
                    </div>
                  }
                </div>
              }
            </section>
          }

          <!-- 2. FACTORY VISIT ROUTE -->
          @case ('route') {
            <section class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">Factory Visit Route</h2>
                  @if (factoryRoute()?.isInherited && factoryRoute()?.resolvedFrom) {
                    <p class="text-xs text-slate-500">
                      Menggunakan rute kunjungan pabrik tingkat {{ factoryRoute()?.resolvedFrom }}.
                    </p>
                  }
                </div>
                <div class="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                  <button
                    type="button"
                    (click)="routeView.set('map')"
                    [class]="
                      routeView() === 'map'
                        ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white'
                        : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-slate-600'
                    "
                  >
                    <app-icon name="map" sizeClass="h-3.5 w-3.5" />
                    <span>Peta Rute</span>
                  </button>
                  <button
                    type="button"
                    (click)="routeView.set('timeline')"
                    [class]="
                      routeView() === 'timeline'
                        ? 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white'
                        : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-slate-600'
                    "
                  >
                    <app-icon name="list" sizeClass="h-3.5 w-3.5" />
                    <span>Timeline Stop</span>
                  </button>
                </div>
              </div>

              @if (factoryRoute(); as routeRes) {
                @if (!routeRes.route) {
                  <app-placeholder-notice
                    title="Rute kunjungan pabrik belum tersedia"
                    [description]="routeRes.mapPlaceholder || 'Rute kunjungan pabrik resmi akan ditampilkan setelah terverifikasi dan dipublikasikan oleh panitia.'"
                  />
                } @else {
                  @if (!routeRes.route.isVerified || routeRes.route.isPlaceholder || !resolvedRouteMapUrl()) {
                    <app-placeholder-notice
                      title="Peta/Rute kunjungan pabrik menunggu verifikasi final"
                      [description]="routeRes.mapPlaceholder || 'Pastikan mengikuti arahan pemandu lapangan resmi ADM selama di area pabrik.'"
                    />
                  }

                  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <h3 class="text-base font-bold text-slate-900">{{ routeRes.route.title }}</h3>
                      @if (routeRes.route.isVerified) {
                        <span class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <app-icon name="check-circle" sizeClass="h-3.5 w-3.5" />
                          <span>Terverifikasi Panitia</span>
                        </span>
                      }
                    </div>
                    @if (routeRes.route.description) {
                      <p class="text-sm text-slate-700">{{ routeRes.route.description }}</p>
                    }
                    @if (routeRes.route.safetyNotice) {
                      <div class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                        <app-icon name="alert-triangle" sizeClass="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span>{{ routeRes.route.safetyNotice }}</span>
                      </div>
                    }
                  </div>

                  @if (routeView() === 'map' && resolvedRouteMapUrl(); as mapImg) {
                    <div class="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                      <div class="relative overflow-hidden rounded-xl bg-slate-100">
                        <img
                          [src]="mapImg"
                          [alt]="'Peta ' + routeRes.route.title"
                          class="max-h-[420px] w-full object-contain"
                        />
                        @for (stop of routeRes.route.stops; track stop.id; let idx = $index) {
                          @if (stop.mapCoordX !== null && stop.mapCoordY !== null) {
                            <button
                              type="button"
                              (click)="selectedStopId.set(stop.id)"
                              [style.left.%]="stop.mapCoordX"
                              [style.top.%]="stop.mapCoordY"
                              [attr.aria-label]="'Pilih titik ' + (idx + 1) + ': ' + stop.title"
                              [class]="
                                selectedStopId() === stop.id
                                  ? 'absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-indigo-900 text-xs font-bold text-white shadow-md'
                                  : 'absolute flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-slate-900/90 text-xs font-bold text-white shadow'
                              "
                            >
                              {{ idx + 1 }}
                            </button>
                          }
                        }
                      </div>
                      <p class="text-center text-xs text-slate-500">
                        Ketuk nomor titik pada peta untuk menyoroti detail perhentian di bawah.
                      </p>
                    </div>
                  }

                  @if (routeRes.route.stops.length === 0) {
                    <app-empty-state
                      title="Belum ada titik perhentian rute"
                      message="Daftar stop Factory Visit Route belum ditambahkan oleh panitia."
                      icon="map-pin"
                    />
                  } @else {
                    <ol class="space-y-3">
                      @for (stop of routeRes.route.stops; track stop.id; let idx = $index) {
                        <li
                          [class]="
                            selectedStopId() === stop.id
                              ? 'rounded-2xl border-2 border-indigo-500 bg-indigo-50/40 p-4 shadow-xs'
                              : 'rounded-2xl border border-slate-200 bg-white p-4 shadow-xs'
                          "
                        >
                          <div class="flex items-start gap-3">
                            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                              {{ idx + 1 }}
                            </span>
                            <div class="min-w-0 flex-1 space-y-1.5">
                              <div class="flex flex-wrap items-center justify-between gap-2">
                                <h4 class="text-base font-bold text-slate-900">{{ stop.title }}</h4>
                                @if (stop.estimatedDurationMinutes) {
                                  <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                                    ~{{ stop.estimatedDurationMinutes }} menit
                                  </span>
                                }
                              </div>
                              @if (stop.description) {
                                <p class="text-sm text-slate-700">{{ stop.description }}</p>
                              }
                              @if (stop.visitorInstructions) {
                                <div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                                  <span class="font-semibold text-slate-900">Instruksi Pengunjung: </span>
                                  <span>{{ stop.visitorInstructions }}</span>
                                </div>
                              }
                              @if (resolveUrl(stop.imageUrl); as stopImg) {
                                <img
                                  [src]="stopImg"
                                  [alt]="stop.title"
                                  class="mt-2 max-h-56 w-full rounded-xl border border-slate-200 object-cover"
                                />
                              }
                            </div>
                          </div>
                        </li>
                      }
                    </ol>
                  }
                }
              }
            </section>
          }

          <!-- 3. SAFETY & PREPARATION CHECKLIST -->
          @case ('checklist') {
            <section class="space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 class="text-lg font-bold text-slate-900">Safety & Preparation</h2>
                  <p class="text-xs text-slate-600">
                    Centang daftar persiapan pribadi Anda sebelum hari kunjungan (tersimpan di perangkat ini).
                  </p>
                </div>
                @if ((checklist()?.items ?? []).length > 0) {
                  <span class="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                    {{ checkedCount() }} / {{ checklist()!.items.length }} siap
                  </span>
                }
              </div>

              @if ((checklist()?.items ?? []).length === 0) {
                <app-empty-state
                  title="Daftar persiapan belum tersedia"
                  message="Aturan pakaian, keselamatan, dan perlengkapan akan ditampilkan setelah dipublikasikan."
                  icon="check-square"
                />
              } @else {
                <div class="space-y-2.5">
                  @for (item of checklist()!.items; track item.id) {
                    <label
                      class="flex min-h-[56px] cursor-pointer items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
                    >
                      <input
                        type="checkbox"
                        [checked]="isChecked(item.id)"
                        (change)="toggleChecklist(item.id)"
                        class="mt-1 h-5 w-5 shrink-0 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                      <div class="min-w-0 flex-1 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            {{ preparationCategoryLabel(item.category) }}
                          </span>
                          @if (item.isMandatory) {
                            <span class="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                              Wajib
                            </span>
                          }
                        </div>
                        <p
                          class="text-sm font-bold text-slate-900"
                          [class.line-through]="isChecked(item.id)"
                          [class.text-slate-400]="isChecked(item.id)"
                        >
                          {{ item.title }}
                        </p>
                        @if (item.explanation) {
                          <p class="text-xs leading-relaxed text-slate-600">{{ item.explanation }}</p>
                        }
                        @if (item.isPlaceholder) {
                          <p class="text-xs font-semibold text-amber-800">
                            [Menunggu konfirmasi panitia]
                          </p>
                        }
                      </div>
                    </label>
                  }
                </div>
              }
            </section>
          }

          <!-- 4. PARKING -->
          @case ('parking') {
            <section class="space-y-4">
              <h2 class="text-lg font-bold text-slate-900">Parkir & Kedatangan</h2>

              @if (parking()?.placeholderNotice; as pNotice) {
                <app-placeholder-notice
                  title="Arah parkir resmi menunggu konfirmasi"
                  [description]="pNotice"
                />
              }

              @if ((parking()?.items ?? []).length === 0) {
                <app-placeholder-notice
                  title="Informasi parkir belum dipublikasikan"
                  description="Arah gerbang masuk, titik drop-off, dan area parkir resmi akan ditambahkan oleh panitia."
                />
              } @else {
                <div class="space-y-4">
                  @for (park of parking()!.items; track park.id) {
                    <article class="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <h3 class="flex items-center gap-2 text-base font-bold text-slate-900">
                          <app-icon name="car" sizeClass="h-5 w-5 text-slate-700" />
                          <span>{{ park.title }}</span>
                        </h3>
                        @if (park.isPlaceholder) {
                          <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            Placeholder
                          </span>
                        }
                      </div>

                      @if (park.entryGate) {
                        <p class="text-xs font-semibold text-indigo-900">
                          Gerbang Masuk: {{ park.entryGate }}
                        </p>
                      }
                      @if (park.description) {
                        <p class="text-sm text-slate-700">{{ park.description }}</p>
                      }
                      @if (park.arrivalGuidance) {
                        <div class="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                          <span class="font-semibold text-slate-900">Panduan Kedatangan: </span>
                          <span>{{ park.arrivalGuidance }}</span>
                        </div>
                      }
                      @if (resolveUrl(park.mapUrl); as mapUrl) {
                        <img
                          [src]="mapUrl"
                          [alt]="'Peta parkir ' + park.title"
                          class="max-h-80 w-full rounded-xl border border-slate-200 object-contain bg-slate-50"
                        />
                      }
                      @if (park.notes) {
                        <p class="text-xs text-slate-600">Catatan: {{ park.notes }}</p>
                      }
                    </article>
                  }
                </div>
              }
            </section>
          }

          <!-- 5. ACTIVITIES -->
          @case ('activities') {
            <section class="space-y-4">
              <h2 class="text-lg font-bold text-slate-900">Aktivitas Keluarga & Booth</h2>

              @if ((activities()?.items ?? []).length === 0) {
                <app-empty-state
                  title="Belum ada aktivitas terdaftar"
                  message="Informasi booth, aktivitas anak, dan hiburan untuk Sub-batch ini belum dipublikasikan."
                  icon="sparkles"
                />
              } @else {
                <div class="grid gap-4 sm:grid-cols-2">
                  @for (act of activities()!.items; track act.id) {
                    <article class="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                      <div class="space-y-2.5">
                        @if (resolveUrl(act.imageUrl); as actImg) {
                          <img
                            [src]="actImg"
                            [alt]="act.title"
                            class="h-44 w-full rounded-xl border border-slate-100 object-cover"
                          />
                        }
                        <div class="flex flex-wrap items-center gap-2">
                          @if (act.targetAudience) {
                            <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              {{ act.targetAudience }}
                            </span>
                          }
                          @if (act.isPlaceholder) {
                            <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                              Placeholder
                            </span>
                          }
                        </div>
                        <h3 class="text-base font-bold text-slate-900">{{ act.title }}</h3>
                        @if (act.description) {
                          <p class="text-sm text-slate-700">{{ act.description }}</p>
                        }
                      </div>

                      <div class="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                        @if (act.scheduleText) {
                          <div class="flex items-center gap-1.5">
                            <app-icon name="clock" sizeClass="h-3.5 w-3.5" />
                            <span>{{ act.scheduleText }}</span>
                          </div>
                        }
                        @if (act.location) {
                          <div class="flex items-center gap-1.5">
                            <app-icon name="map-pin" sizeClass="h-3.5 w-3.5" />
                            <span>{{ act.location }}</span>
                          </div>
                        }
                      </div>
                    </article>
                  }
                </div>
              }
            </section>
          }

          <!-- 6. VENUE INFORMATION & FAQ -->
          @case ('information') {
            <section class="space-y-4">
              <h2 class="text-lg font-bold text-slate-900">Venue Information & FAQ</h2>

              @if ((information()?.items ?? []).length === 0) {
                <app-empty-state
                  title="Informasi venue belum tersedia"
                  message="Panduan acara dan pertanyaan umum untuk Sub-batch ini akan ditampilkan setelah dipublikasikan."
                  icon="info"
                />
              } @else {
                <div class="space-y-3">
                  @for (info of information()!.items; track info.id) {
                    <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                          {{ infoCategoryLabel(info.category) }}
                        </span>
                        @if (info.isPlaceholder) {
                          <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            [Menunggu konfirmasi panitia]
                          </span>
                        }
                      </div>
                      <h3 class="text-base font-bold text-slate-900">{{ info.title }}</h3>
                      <p class="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {{ info.bodyMarkdown }}
                      </p>
                    </article>
                  }
                </div>
              }
            </section>
          }

          <!-- 7. EMERGENCY CONTACTS -->
          @case ('emergency') {
            <section class="space-y-4">
              <h2 class="text-lg font-bold text-slate-900">Emergency Contacts</h2>

              @if (emergency()?.officialNotice; as notice) {
                <div class="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-700 shadow-xs">
                  {{ notice }}
                </div>
              }

              @if (emergency()?.placeholderNotice; as pNotice) {
                <app-placeholder-notice
                  title="Kontak darurat resmi menunggu verifikasi"
                  [description]="pNotice"
                />
              }

              @if ((emergency()?.items ?? []).length === 0) {
                <app-placeholder-notice
                  title="Kontak darurat belum dipublikasikan"
                  description="Nomor telepon resmi posko kesehatan, keamanan, dan panitia Sub-batch akan ditampilkan setelah terverifikasi."
                />
              } @else {
                <div class="space-y-3">
                  @for (contact of emergency()!.items; track contact.id) {
                    <article
                      [class]="
                        contact.contactType === 'EMERGENCY'
                          ? 'flex flex-col justify-between gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50/60 p-4 sm:flex-row sm:items-center'
                          : 'flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center'
                      "
                    >
                      <div class="space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span
                            [class]="
                              contact.contactType === 'EMERGENCY'
                                ? 'rounded-full bg-rose-900 px-2.5 py-0.5 text-[11px] font-semibold text-white'
                                : 'rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700'
                            "
                          >
                            {{ contact.contactType === 'EMERGENCY' ? 'Darurat' : 'Layanan Umum' }}
                          </span>
                          @if (contact.isVerified) {
                            <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                              Terverifikasi
                            </span>
                          }
                          @if (contact.isPlaceholder) {
                            <span class="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                              Placeholder
                            </span>
                          }
                        </div>
                        <h3 class="text-base font-bold text-slate-900">{{ contact.label }}</h3>
                        <p class="font-mono text-sm font-semibold text-slate-800">
                          {{ contact.phoneNumber }}
                        </p>
                        @if (contact.instructions) {
                          <p class="text-xs text-slate-600">{{ contact.instructions }}</p>
                        }
                      </div>

                      @if (sanitizeTel(contact.phoneNumber); as tel) {
                        <a
                          [href]="'tel:' + tel"
                          [class]="
                            contact.contactType === 'EMERGENCY'
                              ? 'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-rose-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-rose-800'
                              : 'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-slate-800'
                          "
                        >
                          <app-icon name="phone" sizeClass="h-4 w-4" />
                          <span>Hubungi</span>
                        </a>
                      }
                    </article>
                  }
                </div>
              }
            </section>
          }

          <!-- 8. ANNOUNCEMENTS -->
          @case ('announcements') {
            <section class="space-y-4">
              <h2 class="text-lg font-bold text-slate-900">Pengumuman Sub-batch</h2>

              @if (announcements().length === 0) {
                <app-empty-state
                  title="Belum ada pengumuman aktif"
                  message="Pengumuman untuk Sub-batch ini akan muncul di sini saat dipublikasikan panitia."
                  icon="megaphone"
                />
              } @else {
                <div class="space-y-3">
                  @for (ann of announcements(); track ann.id) {
                    <article class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                      <div class="flex flex-wrap items-center gap-2">
                        <span
                          class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                          [class]="priorityMap[ann.priority].classes"
                        >
                          {{ priorityMap[ann.priority].label }}
                        </span>
                        @if (ann.isPinned) {
                          <span class="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                            Disematkan
                          </span>
                        }
                        <span class="text-[11px] text-slate-500">{{ ann.scopeType }}</span>
                      </div>
                      <h3 class="mt-2 text-base font-bold text-slate-900">{{ ann.title }}</h3>
                      <p class="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                        {{ ann.message }}
                      </p>
                    </article>
                  }
                </div>
              }
            </section>
          }
        }
      }
    </div>
  `,
})
export class SubBatchDetailComponent {
  private readonly api = inject(PublicApiService);
  private readonly router = inject(Router);

  readonly subBatchId = input.required<string>();
  readonly tab = input<string | undefined>(undefined);

  protected readonly tabs = SUB_BATCH_TABS;
  protected readonly activeTab = signal<SubBatchTabId>('agenda');
  protected readonly agendaView = signal<'timeline' | 'compact'>('timeline');
  protected readonly routeView = signal<'map' | 'timeline'>('map');
  protected readonly selectedStopId = signal<string | null>(null);

  protected readonly loading = signal<boolean>(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly subBatch = signal<PublicSubBatchSummary | null>(null);
  protected readonly agenda = signal<ScopedResolution<AgendaItemView> | null>(null);
  protected readonly factoryRoute = signal<PublicFactoryRouteResponse | null>(null);
  protected readonly checklist = signal<ScopedResolution<PreparationItemView> | null>(null);
  protected readonly parking = signal<PublicParkingResponse | null>(null);
  protected readonly activities = signal<ScopedResolution<ActivityView> | null>(null);
  protected readonly information = signal<ScopedResolution<InformationPageView> | null>(null);
  protected readonly emergency = signal<PublicEmergencyContactsResponse | null>(null);
  protected readonly announcements = signal<PublicAnnouncement[]>([]);
  private readonly checkedMap = signal<Record<string, boolean>>({});

  protected readonly resolvedRouteMapUrl = computed(() =>
    this.api.resolveMediaUrl(this.factoryRoute()?.mapUrl),
  );

  protected readonly checkedCount = computed(() => {
    const map = this.checkedMap();
    return (this.checklist()?.items ?? []).filter((item) => Boolean(map[item.id])).length;
  });

  protected readonly priorityMap = PRIORITY_BADGE_MAP;
  protected readonly formatDateId = formatDateId;
  protected readonly formatTimeRange = formatTimeRange;
  protected readonly formatTimeShort = formatTimeShort;

  private lastLoadedSubBatchId: string | null = null;

  constructor() {
    effect(() => {
      const requestedTab = this.tab();
      if (requestedTab && SUB_BATCH_TABS.some((t) => t.id === requestedTab)) {
        this.activeTab.set(requestedTab as SubBatchTabId);
      }
    });

    effect(() => {
      const id = this.subBatchId();
      if (id && id !== this.lastLoadedSubBatchId) {
        this.lastLoadedSubBatchId = id;
        this.loadChecklistState(id);
        this.loadAll(id);
      }
    });
  }

  reload(): void {
    const id = this.subBatchId();
    if (id) {
      this.loadAll(id);
    }
  }

  selectTab(tabId: SubBatchTabId): void {
    this.activeTab.set(tabId);
    void this.router.navigate([], {
      queryParams: { tab: tabId },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  resolveUrl(url: string | null | undefined): string | null {
    return this.api.resolveMediaUrl(url);
  }

  preparationCategoryLabel(cat: PreparationItemView['category']): string {
    return PREPARATION_CATEGORY_LABELS[cat] ?? cat;
  }

  infoCategoryLabel(cat: InformationPageView['category']): string {
    return INFORMATION_CATEGORY_LABELS[cat] ?? cat;
  }

  isChecked(itemId: string): boolean {
    return Boolean(this.checkedMap()[itemId]);
  }

  toggleChecklist(itemId: string): void {
    const next = { ...this.checkedMap(), [itemId]: !this.checkedMap()[itemId] };
    this.checkedMap.set(next);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        `adm_fv_checklist_${this.subBatchId()}`,
        JSON.stringify(next),
      );
    }
  }

  sanitizeTel(phone: string): string | null {
    const cleaned = phone.replace(/[^+\d]/g, '');
    return cleaned.length >= 3 ? cleaned : null;
  }

  private loadChecklistState(id: string): void {
    if (typeof localStorage === 'undefined') {
      this.checkedMap.set({});
      return;
    }
    const raw = localStorage.getItem(`adm_fv_checklist_${id}`);
    if (!raw) {
      this.checkedMap.set({});
      return;
    }
    try {
      this.checkedMap.set(JSON.parse(raw) as Record<string, boolean>);
    } catch {
      this.checkedMap.set({});
    }
  }

  private loadAll(id: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.selectedStopId.set(null);

    this.api.getSubBatch(id).subscribe({
      next: (sub) => {
        this.subBatch.set(sub);
        const bId = sub.batchId;

        forkJoin({
          agenda: this.api
            .getSubBatchAgenda(id)
            .pipe(catchError(() => of(emptyScoped<AgendaItemView>(id, bId)))),
          route: this.api.getSubBatchFactoryRoute(id).pipe(
            catchError(() =>
              of<PublicFactoryRouteResponse>({
                subBatchId: id,
                batchId: bId,
                resolvedFrom: null,
                isInherited: false,
                isOverridden: false,
                route: null,
                mapUrl: null,
                mapPlaceholder: null,
              }),
            ),
          ),
          checklist: this.api
            .getSubBatchChecklist(id)
            .pipe(catchError(() => of(emptyScoped<PreparationItemView>(id, bId)))),
          parking: this.api.getSubBatchParking(id).pipe(
            catchError(() =>
              of<PublicParkingResponse>({
                ...emptyScoped(id, bId),
                placeholderNotice: null,
              }),
            ),
          ),
          activities: this.api
            .getSubBatchActivities(id)
            .pipe(catchError(() => of(emptyScoped<ActivityView>(id, bId)))),
          information: this.api
            .getSubBatchInformation(id)
            .pipe(catchError(() => of(emptyScoped<InformationPageView>(id, bId)))),
          emergency: this.api.getSubBatchEmergencyContacts(id).pipe(
            catchError(() =>
              of<PublicEmergencyContactsResponse>({
                ...emptyScoped(id, bId),
                officialNotice:
                  'Gunakan hanya kontak resmi panitia atau fasilitas keselamatan ADM.',
                placeholderNotice: null,
              }),
            ),
          ),
          announcements: this.api
            .getSubBatchAnnouncements(id)
            .pipe(catchError(() => of<PublicAnnouncement[]>([]))),
        }).subscribe({
          next: (bundle) => {
            this.agenda.set(bundle.agenda);
            this.factoryRoute.set(bundle.route);
            this.checklist.set(bundle.checklist);
            this.parking.set(bundle.parking);
            this.activities.set(bundle.activities);
            this.information.set(bundle.information);
            this.emergency.set(bundle.emergency);
            this.announcements.set(bundle.announcements);
            this.loading.set(false);
          },
        });
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Sub-batch tidak ditemukan atau belum dipublikasikan.'),
        );
        this.loading.set(false);
      },
    });
  }
}
