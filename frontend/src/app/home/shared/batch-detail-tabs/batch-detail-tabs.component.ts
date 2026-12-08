import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { BatchItem } from '../../../core/models/batch.models';
import { RundownItem } from '../../../core/models/rundown.models';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

function rundownTimeOrder(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startTime')?.value as string | undefined;
  const end = group.get('endTime')?.value as string | undefined;
  if (!start || !end) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
    return null;
  }
  return end >= start ? null : { timeOrderInvalid: true };
}

@Component({
  selector: 'app-batch-detail-tabs',
  imports: [DatePipe, FormsModule, ReactiveFormsModule, AppIconComponent],
  template: `
    @if (state.canManageBatches()) {
      <div
        class="mb-4 grid grid-cols-3 gap-1 rounded-xl border border-black/10 bg-[#F7F8F5] p-1"
        role="tablist"
        aria-label="Tab detail batch"
      >
        <button
          type="button"
          role="tab"
          class="min-h-[38px] rounded-lg text-xs font-bold transition-colors"
          [class]="
            state.batchDetailTab() === 'detail'
              ? 'bg-[#14171A] text-white'
              : 'text-[#5C636A] hover:text-[#14171A]'
          "
          [attr.aria-selected]="state.batchDetailTab() === 'detail'"
          (click)="state.batchDetailTab.set('detail')"
        >
          Detail
        </button>
        <button
          type="button"
          role="tab"
          class="min-h-[38px] rounded-lg text-xs font-bold transition-colors"
          [class]="
            state.batchDetailTab() === 'rundown'
              ? 'bg-[#14171A] text-white'
              : 'text-[#5C636A] hover:text-[#14171A]'
          "
          [attr.aria-selected]="state.batchDetailTab() === 'rundown'"
          (click)="state.batchDetailTab.set('rundown')"
        >
          Rundown ({{ state.rundownItems().length }})
        </button>
        <button
          type="button"
          role="tab"
          class="min-h-[38px] rounded-lg text-xs font-bold transition-colors"
          [class]="
            state.batchDetailTab() === 'peserta'
              ? 'bg-[#14171A] text-white'
              : 'text-[#5C636A] hover:text-[#14171A]'
          "
          [attr.aria-selected]="state.batchDetailTab() === 'peserta'"
          (click)="state.batchDetailTab.set('peserta')"
        >
          Peserta ({{ state.participantCount() }}/{{ batch().quota }})
        </button>
      </div>
    }

    @switch (state.batchDetailTab()) {
      @case ('detail') {
        <div class="grid gap-4">
          <dl class="grid grid-cols-2 gap-3">
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <dt class="font-mono-tabular text-[10px] uppercase tracking-wider text-[#5C636A]">
                Tanggal
              </dt>
              <dd class="font-mono-tabular mt-1 text-sm font-bold">
                {{ batch().visitDate | date: 'dd MMMM yyyy' }}
              </dd>
            </div>
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <dt class="font-mono-tabular text-[10px] uppercase tracking-wider text-[#5C636A]">
                Waktu
              </dt>
              <dd class="font-mono-tabular mt-1 text-sm font-bold">
                {{ batch().startTime }} – {{ batch().endTime }} WIB
              </dd>
            </div>
            <div class="rounded-xl border border-black/10 p-3.5">
              <dt class="font-mono-tabular text-[10px] uppercase tracking-wider text-[#5C636A]">
                Kuota
              </dt>
              <dd class="font-mono-tabular mt-1 text-base font-bold text-[#B3121D]">
                {{ batch().quota }} peserta
              </dd>
            </div>
            <div class="rounded-xl border border-black/10 p-3.5">
              <dt class="font-mono-tabular text-[10px] uppercase tracking-wider text-[#5C636A]">
                Lokasi
              </dt>
              <dd class="mt-1 text-sm font-bold">{{ batch().location }}</dd>
            </div>
          </dl>

          @if (batch().notes) {
            <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
              <span class="font-mono-tabular text-[10px] uppercase tracking-wider text-[#5C636A]">
                Catatan
              </span>
              <p class="mt-1 text-xs leading-relaxed text-[#14171A]">
                {{ batch().notes }}
              </p>
            </div>
          }

          @if (state.canManageBatches()) {
            <div>
              <span class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]">
                Ubah Status Batch
              </span>
              <div class="mt-2 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  class="min-h-[42px] rounded-xl border text-xs font-bold transition-all active:scale-[0.97]"
                  [class]="
                    batch().status === 'open'
                      ? 'border-[#3E9A2B] bg-[#3E9A2B] text-white'
                      : 'border-black/10 bg-[#F7F8F5] text-[#14171A]'
                  "
                  (click)="state.updateBatchStatus(batch().id, 'open')"
                >
                  Dibuka
                </button>
                <button
                  type="button"
                  class="min-h-[42px] rounded-xl border text-xs font-bold transition-all active:scale-[0.97]"
                  [class]="
                    batch().status === 'draft'
                      ? 'border-[#FACC15] bg-[#FACC15] text-[#14171A]'
                      : 'border-black/10 bg-[#F7F8F5] text-[#14171A]'
                  "
                  (click)="state.updateBatchStatus(batch().id, 'draft')"
                >
                  Draf
                </button>
                <button
                  type="button"
                  class="min-h-[42px] rounded-xl border text-xs font-bold transition-all active:scale-[0.97]"
                  [class]="
                    batch().status === 'closed'
                      ? 'border-[#14171A] bg-[#14171A] text-white'
                      : 'border-black/10 bg-[#F7F8F5] text-[#14171A]'
                  "
                  (click)="state.updateBatchStatus(batch().id, 'closed')"
                >
                  Ditutup
                </button>
              </div>
            </div>

            @if (state.confirmDeleteBatchId() === batch().id) {
              <div class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 p-4">
                <p class="text-xs font-bold text-[#B3121D]">
                  Yakin ingin menghapus batch "{{ batch().name }}"? Tindakan ini tidak dapat dibatalkan.
                </p>
                <div class="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    class="min-h-[42px] rounded-xl border border-black/10 bg-white text-xs font-bold text-[#14171A] active:scale-[0.97]"
                    (click)="state.cancelDeleteBatch()"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    class="min-h-[42px] rounded-xl bg-[#D91E2A] text-xs font-bold text-white active:scale-[0.97]"
                    (click)="state.confirmDeleteBatch(batch().id)"
                  >
                    Ya, Hapus
                  </button>
                </div>
              </div>
            } @else {
              <button
                type="button"
                class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 text-xs font-bold text-[#B3121D] transition-colors hover:bg-[#D91E2A] hover:text-white active:scale-[0.97]"
                (click)="state.requestDeleteBatch(batch().id)"
              >
                <app-icon name="trash" [size]="15" />
                <span>Hapus Batch</span>
              </button>
            }
          } @else {
            <button
              type="button"
              class="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#14171A] text-xs font-bold text-white active:scale-[0.97]"
              (click)="state.closeBatchDetail()"
            >
              Tutup
            </button>
          }
        </div>
      }

      @case ('rundown') {
        <div class="grid gap-4">
          @if (state.rundownError()) {
            <p
              class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#B3121D]"
              role="alert"
            >
              {{ state.rundownError() }}
            </p>
          }

          <!-- Copy Rundown Control -->
          <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
            <label
              for="copy-rundown-select"
              class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]"
            >
              Salin Rundown dari Batch Lain
            </label>
            <div class="mt-2 flex gap-2">
              <select
                id="copy-rundown-select"
                [ngModel]="copySourceId()"
                (ngModelChange)="copySourceId.set($event); confirmCopyOpen.set(false)"
                class="h-10 min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-2.5 text-xs font-medium text-[#14171A] outline-none focus:border-[#D91E2A]"
              >
                <option [ngValue]="null">Pilih batch sumber...</option>
                @for (b of otherBatches(); track b.id) {
                  <option [ngValue]="b.id">{{ b.code }} — {{ b.name }}</option>
                }
              </select>
              <button
                type="button"
                [disabled]="!copySourceId() || state.rundownSaving()"
                class="h-10 shrink-0 rounded-xl bg-[#14171A] px-3.5 text-xs font-bold text-white disabled:opacity-40 active:scale-[0.97]"
                (click)="onCopyClick()"
              >
                Salin
              </button>
            </div>

            @if (confirmCopyOpen()) {
              <div class="mt-3 rounded-xl border border-[#FACC15]/60 bg-[#FACC15]/20 p-3">
                <p class="text-xs font-semibold text-[#14171A]">
                  Rundown batch ini sudah berisi {{ state.rundownItems().length }} kegiatan dan akan diganti seluruhnya. Lanjutkan?
                </p>
                <div class="mt-2 flex gap-2">
                  <button
                    type="button"
                    class="h-9 flex-1 rounded-lg border border-black/10 bg-white text-xs font-bold"
                    (click)="confirmCopyOpen.set(false)"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    class="h-9 flex-1 rounded-lg bg-[#D91E2A] text-xs font-bold text-white"
                    (click)="executeCopy()"
                  >
                    Ya, Ganti
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Inline Add / Edit Form -->
          @if (formOpen()) {
            <form
              class="grid gap-3 rounded-xl border border-black/15 bg-white p-3.5"
              [formGroup]="rundownForm"
              (ngSubmit)="submitRundown()"
              novalidate
            >
              <div class="flex items-center justify-between">
                <span class="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#B3121D]">
                  {{ editingId() ? 'Edit Kegiatan' : 'Tambah Kegiatan' }}
                </span>
                <button
                  type="button"
                  class="text-xs font-semibold text-[#5C636A] hover:text-[#14171A]"
                  (click)="cancelRundownForm()"
                >
                  Tutup
                </button>
              </div>

              <div>
                <input
                  type="text"
                  formControlName="title"
                  aria-label="Judul kegiatan"
                  placeholder="Judul kegiatan (misal: Registrasi Peserta)"
                  class="h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-medium outline-none focus:border-[#D91E2A] focus:bg-white"
                />
                @if (rundownForm.controls.title.touched && rundownForm.controls.title.invalid) {
                  <small class="mt-1 block text-[11px] font-medium text-[#B3121D]">
                    Judul kegiatan wajib diisi.
                  </small>
                }
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <input
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    formControlName="startTime"
                    aria-label="Jam mulai"
                    placeholder="08:00"
                    class="font-mono-tabular h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-semibold outline-none focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    inputmode="numeric"
                    maxlength="5"
                    formControlName="endTime"
                    aria-label="Jam selesai"
                    placeholder="08:30"
                    class="font-mono-tabular h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-semibold outline-none focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>
              </div>
              @if (rundownForm.hasError('timeOrderInvalid')) {
                <small class="text-[11px] font-medium text-[#B3121D]">
                  Jam selesai tidak boleh lebih awal dari jam mulai.
                </small>
              }

              <div class="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  formControlName="pic"
                  aria-label="PIC"
                  placeholder="PIC (opsional)"
                  class="h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs outline-none focus:border-[#D91E2A] focus:bg-white"
                />
                <input
                  type="text"
                  formControlName="location"
                  aria-label="Lokasi"
                  placeholder="Lokasi (opsional)"
                  class="h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs outline-none focus:border-[#D91E2A] focus:bg-white"
                />
              </div>

              <textarea
                rows="2"
                formControlName="description"
                aria-label="Deskripsi kegiatan"
                placeholder="Deskripsi singkat (opsional)"
                class="w-full rounded-xl border border-black/15 bg-[#F7F8F5] p-2.5 text-xs outline-none focus:border-[#D91E2A] focus:bg-white"
              ></textarea>

              <button
                type="submit"
                [disabled]="state.rundownSaving()"
                class="min-h-[42px] w-full rounded-xl bg-[#D91E2A] text-xs font-bold text-white active:scale-[0.97] disabled:opacity-60"
              >
                {{ state.rundownSaving() ? 'Menyimpan...' : editingId() ? 'Simpan Perubahan' : 'Simpan Kegiatan' }}
              </button>
            </form>
          } @else {
            <button
              type="button"
              class="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#D91E2A] text-xs font-bold text-white active:scale-[0.97]"
              (click)="openAddRundown()"
            >
              <app-icon name="plus" [size]="15" />
              <span>Tambah Kegiatan</span>
            </button>
          }

          <!-- Ordered Rundown Items -->
          @if (state.rundownLoading()) {
            <p class="py-6 text-center text-xs text-[#5C636A]">
              Memuat susunan acara...
            </p>
          } @else {
            <ul class="m-0 grid list-none gap-2.5 p-0">
              @for (item of state.rundownItems(); track item.id) {
                <li class="rounded-xl border border-black/10 bg-white p-3.5">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <span class="font-mono-tabular inline-block rounded-md bg-[#F7F8F5] px-2 py-0.5 text-[11px] font-bold text-[#B3121D]">
                        {{ item.startTime }} – {{ item.endTime }} WIB
                      </span>
                      <p class="mt-1.5 text-sm font-bold text-[#14171A]">
                        {{ item.title }}
                      </p>
                      @if (item.pic || item.location) {
                        <p class="mt-0.5 text-[11px] text-[#5C636A]">
                          {{ item.location || '-' }} · PIC: {{ item.pic || '-' }}
                        </p>
                      }
                      @if (item.description) {
                        <p class="mt-1 text-xs leading-relaxed text-[#5C636A]">
                          {{ item.description }}
                        </p>
                      }
                    </div>

                    <div class="flex shrink-0 gap-1">
                      <button
                        type="button"
                        class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-black/10 bg-[#F7F8F5] text-xs font-bold text-[#14171A] hover:border-[#D91E2A]"
                        aria-label="Edit kegiatan"
                        (click)="openEditRundown(item)"
                      >
                        <app-icon name="sliders" [size]="14" />
                      </button>
                      <button
                        type="button"
                        class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D91E2A]/25 bg-[#D91E2A]/10 text-[#B3121D] hover:bg-[#D91E2A] hover:text-white"
                        aria-label="Hapus kegiatan"
                        (click)="state.deleteRundownItem(batch().id, item.id)"
                      >
                        <app-icon name="trash" [size]="14" />
                      </button>
                    </div>
                  </div>
                </li>
              } @empty {
                <li class="rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-6 text-center text-xs text-[#5C636A]">
                  Belum ada kegiatan pada rundown batch ini.
                </li>
              }
            </ul>
          }
        </div>
      }

      @case ('peserta') {
        <div class="grid gap-4">
          <div class="flex items-center justify-between rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
            <div>
              <span class="font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#5C636A]">
                Terisi / Kuota
              </span>
              <p class="font-mono-tabular mt-0.5 text-base font-bold">
                {{ state.participantCount() }} / {{ batch().quota }} peserta
              </p>
            </div>
            @if (state.participantCount() >= batch().quota) {
              <span class="font-mono-tabular rounded-full bg-[#D91E2A]/15 px-2.5 py-1 text-[10px] font-bold text-[#B3121D]">
                KUOTA PENUH
              </span>
            }
          </div>

          @if (state.participantsError()) {
            <p
              class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#B3121D]"
              role="alert"
            >
              {{ state.participantsError() }}
            </p>
          }

          @if (state.participantNotice()) {
            <p
              class="rounded-xl border border-[#3E9A2B]/30 bg-[#3E9A2B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#2E7A1F]"
              role="status"
            >
              {{ state.participantNotice() }}
            </p>
          }

          <!-- Assign Participant Picker -->
          <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
            <label
              for="assign-participant-select"
              class="font-mono-tabular block text-[10px] font-bold uppercase tracking-wider text-[#5C636A]"
            >
              Tugaskan Peserta ke Batch Ini
            </label>
            <div class="mt-2 flex gap-2">
              <select
                id="assign-participant-select"
                [ngModel]="selectedUserId()"
                (ngModelChange)="selectedUserId.set($event)"
                class="h-10 min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-2.5 text-xs font-medium text-[#14171A] outline-none focus:border-[#D91E2A]"
              >
                <option [ngValue]="null">Pilih akun peserta...</option>
                @for (u of assignableUsers(); track u.id) {
                  <option [ngValue]="u.id">
                    {{ u.username }} — {{ u.name }}
                    @if (u.batchCode) {
                      (saat ini: {{ u.batchCode }})
                    }
                  </option>
                }
              </select>
              <button
                type="button"
                [disabled]="!selectedUserId() || state.participantsSaving() || state.participantCount() >= batch().quota"
                class="h-10 shrink-0 rounded-xl bg-[#D91E2A] px-3.5 text-xs font-bold text-white disabled:opacity-40 active:scale-[0.97]"
                (click)="assignSelected()"
              >
                Tugaskan
              </button>
            </div>
          </div>

          <!-- Search & Assigned List -->
          <input
            type="search"
            aria-label="Cari peserta di batch ini"
            [ngModel]="participantSearch()"
            (ngModelChange)="participantSearch.set($event)"
            placeholder="Cari NPK atau nama peserta..."
            class="h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-xs font-medium outline-none focus:border-[#D91E2A] focus:bg-white"
          />

          @if (state.participantsLoading()) {
            <p class="py-6 text-center text-xs text-[#5C636A]">
              Memuat daftar peserta...
            </p>
          } @else {
            <ul class="m-0 grid list-none gap-2 p-0">
              @for (p of filteredParticipants(); track p.id) {
                <li class="flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-white px-3.5 py-2.5">
                  <div class="min-w-0">
                    <p class="truncate text-xs font-bold text-[#14171A]">{{ p.name }}</p>
                    <p class="font-mono-tabular text-[11px] text-[#5C636A]">{{ p.username }}</p>
                  </div>
                  <button
                    type="button"
                    [disabled]="state.participantsSaving()"
                    class="min-h-[36px] shrink-0 rounded-lg border border-[#D91E2A]/25 bg-[#D91E2A]/10 px-2.5 text-[11px] font-bold text-[#B3121D] hover:bg-[#D91E2A] hover:text-white active:scale-[0.97]"
                    (click)="state.unassignParticipant(batch().id, p.id)"
                  >
                    Lepas
                  </button>
                </li>
              } @empty {
                <li class="rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-6 text-center text-xs text-[#5C636A]">
                  Belum ada peserta yang ditugaskan ke batch ini.
                </li>
              }
            </ul>
          }
        </div>
      }
    }
  `,
})
export class BatchDetailTabsComponent {
  readonly state = inject(HomeDashboardStateService);
  private readonly fb = inject(FormBuilder);

  readonly batch = input.required<BatchItem>();

  readonly copySourceId = signal<number | null>(null);
  readonly confirmCopyOpen = signal<boolean>(false);
  readonly formOpen = signal<boolean>(false);
  readonly editingId = signal<number | null>(null);

  readonly selectedUserId = signal<number | null>(null);
  readonly participantSearch = signal<string>('');

  readonly otherBatches = computed(() =>
    this.state.batches().filter((b) => b.id !== this.batch().id),
  );

  readonly assignableUsers = computed(() =>
    this.state
      .availableParticipants()
      .filter((u) => u.batchId !== this.batch().id),
  );

  readonly filteredParticipants = computed(() => {
    const q = this.participantSearch().trim().toLowerCase();
    return this.state.participants().filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q),
    );
  });

  readonly rundownForm = this.fb.nonNullable.group(
    {
      title: ['', [Validators.required, Validators.maxLength(150)]],
      startTime: [
        '08:00',
        [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)],
      ],
      endTime: [
        '09:00',
        [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)],
      ],
      pic: ['', [Validators.maxLength(120)]],
      location: ['', [Validators.maxLength(120)]],
      description: ['', [Validators.maxLength(500)]],
    },
    { validators: rundownTimeOrder },
  );

  openAddRundown(): void {
    this.editingId.set(null);
    this.rundownForm.reset({
      title: '',
      startTime: '08:00',
      endTime: '09:00',
      pic: '',
      location: '',
      description: '',
    });
    this.formOpen.set(true);
  }

  openEditRundown(item: RundownItem): void {
    this.editingId.set(item.id);
    this.rundownForm.reset({
      title: item.title,
      startTime: item.startTime,
      endTime: item.endTime,
      pic: item.pic ?? '',
      location: item.location ?? '',
      description: item.description ?? '',
    });
    this.formOpen.set(true);
  }

  cancelRundownForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  submitRundown(): void {
    if (this.rundownForm.invalid) {
      this.rundownForm.markAllAsTouched();
      return;
    }
    const raw = this.rundownForm.getRawValue();
    const batchId = this.batch().id;
    const editId = this.editingId();

    if (editId) {
      this.state.updateRundownItem(batchId, editId, {
        title: raw.title.trim(),
        startTime: raw.startTime,
        endTime: raw.endTime,
        pic: raw.pic.trim() || null,
        location: raw.location.trim() || null,
        description: raw.description.trim() || null,
      });
    } else {
      this.state.createRundownItem(batchId, {
        title: raw.title.trim(),
        startTime: raw.startTime,
        endTime: raw.endTime,
        pic: raw.pic.trim() || undefined,
        location: raw.location.trim() || undefined,
        description: raw.description.trim() || undefined,
      });
    }
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  onCopyClick(): void {
    if (!this.copySourceId()) return;
    if (this.state.rundownItems().length > 0) {
      this.confirmCopyOpen.set(true);
      return;
    }
    this.executeCopy();
  }

  executeCopy(): void {
    const sourceId = this.copySourceId();
    if (!sourceId) return;
    this.confirmCopyOpen.set(false);
    this.state.copyRundown(this.batch().id, sourceId);
  }

  assignSelected(): void {
    const userId = this.selectedUserId();
    if (!userId) return;
    this.state.assignParticipant(this.batch().id, userId);
    this.selectedUserId.set(null);
  }
}
