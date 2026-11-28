import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import {
  AdminAssignment,
  AdminBatch,
  AdminParticipant,
  AdminSubBatch,
  ParticipantStatus,
} from '../../core/models/admin.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { formatApiErrorMessage } from '../../core/services/public-api.service';
import { AppIconComponent } from '../../shared/components/icon/app-icon.component';
import { nullIfBlank } from '../shared/admin-helpers';

@Component({
  selector: 'app-admin-participants',
  standalone: true,
  imports: [FormsModule, AppIconComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold text-slate-900">Peserta, PIN & Penugasan Sub-batch</h1>
          <p class="text-sm text-slate-600">
            Kelola akun peserta (Kode Peserta + PIN 6 digit yang diterbitkan Admin), reset PIN, dan penempatan Batch/Sub-batch.
          </p>
        </div>

        <button
          type="button"
          (click)="openCreateModal()"
          class="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <app-icon name="plus" sizeClass="h-4 w-4" />
          <span>Tambah Peserta</span>
        </button>
      </div>

      <!-- One-time Issued PIN Display -->
      @if (issuedPinBanner(); as pinInfo) {
        <div
          role="status"
          class="rounded-2xl border-2 border-indigo-300 bg-indigo-50 p-4 text-sm text-indigo-950 shadow-xs"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-1">
              <p class="font-bold">PIN Peserta Diterbitkan (Catat Sekarang — Hanya Ditampilkan Sekali)</p>
              <p class="text-xs">
                Kode Peserta: <strong class="font-mono text-sm">{{ pinInfo.participantCode }}</strong>
                • PIN Baru: <strong class="rounded bg-white px-2 py-0.5 font-mono text-base tracking-widest text-indigo-900">{{ pinInfo.issuedPin }}</strong>
              </p>
              <p class="text-[11px] text-indigo-800">
                Jangan menggunakan tanggal lahir sebagai PIN. Bagikan PIN ini kepada peserta secara aman.
              </p>
            </div>
            <button
              type="button"
              (click)="issuedPinBanner.set(null)"
              class="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-900"
            >
              Tutup
            </button>
          </div>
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

      <!-- Filters -->
      <section class="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-4">
        <input
          type="search"
          [ngModel]="filterSearch()"
          (ngModelChange)="filterSearch.set($event)"
          placeholder="Cari kode / nama / departemen..."
          class="min-h-[40px] rounded-xl border border-slate-300 px-3 text-sm"
        />
        <select
          [ngModel]="filterStatus()"
          (ngModelChange)="filterStatus.set($event); loadParticipants()"
          class="min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700"
        >
          <option value="">Semua Status</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
        <select
          [ngModel]="filterBatchId()"
          (ngModelChange)="filterBatchId.set($event); filterSubBatchId.set(''); loadParticipants()"
          class="min-h-[40px] rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700"
        >
          <option value="">Semua Batch</option>
          @for (b of batches(); track b.id) {
            <option [value]="b.id">{{ b.code }} — {{ b.name }}</option>
          }
        </select>
        <div class="flex gap-2">
          <select
            [ngModel]="filterSubBatchId()"
            (ngModelChange)="filterSubBatchId.set($event); loadParticipants()"
            class="min-h-[40px] flex-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-700"
          >
            <option value="">Semua Sub-batch</option>
            @for (sub of filteredSubBatchesForFilter(); track sub.id) {
              <option [value]="sub.id">{{ sub.code }} — {{ sub.name }}</option>
            }
          </select>
          <button
            type="button"
            (click)="loadParticipants()"
            class="min-h-[40px] rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
          >
            Cari
          </button>
        </div>
      </section>

      <!-- Create Participant Form -->
      @if (showCreateForm()) {
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-bold text-slate-900">Tambah Peserta Baru</h2>
            <button type="button" (click)="showCreateForm.set(false)" class="text-slate-500">
              <app-icon name="x" sizeClass="h-4 w-4" />
            </button>
          </div>
          <form (ngSubmit)="submitCreateParticipant()" class="grid gap-3 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-semibold text-slate-700">Kode Peserta *</label>
              <input
                name="participantCode"
                type="text"
                [(ngModel)]="createForm.participantCode"
                placeholder="ADM-1001"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm uppercase"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Nama Lengkap *</label>
              <input
                name="fullName"
                type="text"
                [(ngModel)]="createForm.fullName"
                placeholder="Nama lengkap peserta"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Departemen</label>
              <input
                name="department"
                type="text"
                [(ngModel)]="createForm.department"
                placeholder="Assembly / Quality / dll."
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Email</label>
              <input
                name="email"
                type="email"
                [(ngModel)]="createForm.email"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">No. HP</label>
              <input
                name="phone"
                type="text"
                [(ngModel)]="createForm.phone"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">
                Custom PIN 6 digit (opsional — kosongkan untuk acak otomatis)
              </label>
              <input
                name="customPin"
                type="text"
                maxlength="6"
                inputmode="numeric"
                [(ngModel)]="createForm.customPin"
                placeholder="Contoh: 482910"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 font-mono text-sm"
              />
            </div>
            <div class="flex items-center justify-between sm:col-span-2 pt-1">
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  name="issuePin"
                  [(ngModel)]="createForm.issuePin"
                  class="h-4 w-4 rounded border-slate-300"
                />
                <span>Terbitkan PIN langsung saat pembuatan</span>
              </label>
              <div class="flex gap-2">
                <button
                  type="button"
                  (click)="showCreateForm.set(false)"
                  class="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  [disabled]="saving()"
                  class="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white"
                >
                  Simpan Peserta
                </button>
              </div>
            </div>
          </form>
        </section>
      }

      <!-- Assign Sub-batch Panel -->
      @if (assignTarget(); as p) {
        <section class="rounded-2xl border-2 border-indigo-200 bg-white p-5 shadow-xs space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="text-base font-bold text-slate-900">
                Tugaskan / Pindahkan Sub-batch: {{ p.participantCode }} ({{ p.fullName }})
              </h2>
              <p class="text-xs text-slate-500">
                Penempatan sebelumnya otomatis dicatat sebagai riwayat REASSIGNED oleh backend.
              </p>
            </div>
            <button type="button" (click)="assignTarget.set(null)" class="text-slate-500">
              <app-icon name="x" sizeClass="h-4 w-4" />
            </button>
          </div>

          <form (ngSubmit)="submitAssignment()" class="grid gap-3 sm:grid-cols-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700">Pilih Batch *</label>
              <select
                name="assignBatchId"
                [(ngModel)]="assignForm.batchId"
                (ngModelChange)="assignForm.subBatchId = ''"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="">-- Pilih Batch --</option>
                @for (b of batches(); track b.id) {
                  <option [value]="b.id">{{ b.code }} — {{ b.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Pilih Sub-batch *</label>
              <select
                name="assignSubBatchId"
                [(ngModel)]="assignForm.subBatchId"
                required
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              >
                <option value="">-- Pilih Sub-batch --</option>
                @for (sub of assignSubBatchOptions(); track sub.id) {
                  <option [value]="sub.id">{{ sub.code }} — {{ sub.name }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700">Catatan</label>
              <input
                name="assignNotes"
                type="text"
                [(ngModel)]="assignForm.notes"
                placeholder="Opsional"
                class="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>
            <div class="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                (click)="assignTarget.set(null)"
                class="min-h-[38px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                [disabled]="saving() || !assignForm.batchId || !assignForm.subBatchId"
                class="min-h-[38px] rounded-xl bg-indigo-900 px-4 text-xs font-semibold text-white disabled:opacity-50"
              >
                Simpan Penugasan
              </button>
            </div>
          </form>
        </section>
      }

      <!-- History Panel -->
      @if (historyTarget(); as hp) {
        <section class="rounded-2xl border border-slate-300 bg-white p-5 shadow-xs space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-bold text-slate-900">
              Riwayat Penugasan: {{ hp.participantCode }} — {{ hp.fullName }}
            </h2>
            <button type="button" (click)="historyTarget.set(null)" class="text-slate-500">
              <app-icon name="x" sizeClass="h-4 w-4" />
            </button>
          </div>

          @if (assignmentHistory().length === 0) {
            <p class="text-xs text-slate-500">Peserta ini belum pernah ditempatkan pada Sub-batch.</p>
          } @else {
            <div class="space-y-2">
              @for (item of assignmentHistory(); track item.id) {
                <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                  <div>
                    <span class="font-bold text-slate-900">
                      {{ item.batch?.code || item.batchId }} • {{ item.subBatch?.code || item.subBatchId }}
                    </span>
                    <span class="ml-2 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {{ item.assignmentStatus }}
                    </span>
                    @if (item.notes) {
                      <p class="mt-0.5 text-slate-500">Catatan: {{ item.notes }}</p>
                    }
                  </div>
                  @if (item.isCurrent) {
                    <button
                      type="button"
                      (click)="cancelAssignment(item.id, hp.id)"
                      class="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-800 hover:bg-rose-100"
                    >
                      Batalkan Penugasan Aktif
                    </button>
                  }
                </div>
              }
            </div>
          }
        </section>
      }

      <!-- Participants Table -->
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        @if (loading()) {
          <div class="p-6 text-xs text-slate-500">Memuat data peserta...</div>
        } @else if (participants().length === 0) {
          <div class="p-6 text-center text-xs text-slate-500">
            Tidak ada peserta ditemukan sesuai filter saat ini.
          </div>
        } @else {
          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead class="bg-slate-50 text-slate-600">
                <tr>
                  <th class="px-4 py-3 font-semibold">Kode</th>
                  <th class="px-4 py-3 font-semibold">Nama & Dept</th>
                  <th class="px-4 py-3 font-semibold">Penugasan Aktif</th>
                  <th class="px-4 py-3 font-semibold">Status & PIN</th>
                  <th class="px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (p of participants(); track p.id) {
                  <tr>
                    <td class="px-4 py-3 font-mono font-bold text-slate-900">{{ p.participantCode }}</td>
                    <td class="px-4 py-3">
                      <p class="font-semibold text-slate-900">{{ p.fullName }}</p>
                      <p class="text-slate-500">{{ p.department || '-' }}</p>
                    </td>
                    <td class="px-4 py-3">
                      @if (currentAssignmentFor(p.id); as curr) {
                        <span class="rounded-lg bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-900">
                          {{ curr.batch?.code || '?' }} • {{ curr.subBatch?.code || '?' }}
                        </span>
                      } @else {
                        <span class="text-slate-400">Belum ditugaskan</span>
                      }
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          (click)="toggleParticipantStatus(p)"
                          [class]="
                            p.status === 'ACTIVE'
                              ? 'rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800'
                              : 'rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600'
                          "
                        >
                          {{ p.status }}
                        </button>
                        <span class="text-slate-500">
                          {{ p.hasPin ? 'PIN Siap' : 'Tanpa PIN' }}
                        </span>
                      </div>
                    </td>
                    <td class="px-4 py-3">
                      <div class="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          (click)="openAssignPanel(p)"
                          class="rounded-lg bg-indigo-900 px-2.5 py-1 font-semibold text-white hover:bg-indigo-800"
                        >
                          Tugaskan
                        </button>
                        <button
                          type="button"
                          (click)="resetPin(p)"
                          class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <app-icon name="key" sizeClass="h-3.5 w-3.5" />
                          <span>Reset PIN</span>
                        </button>
                        <button
                          type="button"
                          (click)="openHistoryPanel(p)"
                          class="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Riwayat
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
})
export class AdminParticipantsComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  protected readonly loading = signal<boolean>(true);
  protected readonly saving = signal<boolean>(false);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly issuedPinBanner = signal<{
    participantCode: string;
    issuedPin: string;
  } | null>(null);

  protected readonly batches = signal<AdminBatch[]>([]);
  protected readonly subBatches = signal<AdminSubBatch[]>([]);
  protected readonly participants = signal<AdminParticipant[]>([]);
  protected readonly currentAssignments = signal<AdminAssignment[]>([]);

  protected readonly filterSearch = signal<string>('');
  protected readonly filterStatus = signal<'' | ParticipantStatus>('');
  protected readonly filterBatchId = signal<string>('');
  protected readonly filterSubBatchId = signal<string>('');

  protected readonly showCreateForm = signal<boolean>(false);
  protected createForm = {
    participantCode: '',
    fullName: '',
    department: '',
    email: '',
    phone: '',
    customPin: '',
    issuePin: true,
  };

  protected readonly assignTarget = signal<AdminParticipant | null>(null);
  protected assignForm = {
    batchId: '',
    subBatchId: '',
    notes: '',
  };

  protected readonly historyTarget = signal<AdminParticipant | null>(null);
  protected readonly assignmentHistory = signal<AdminAssignment[]>([]);

  protected readonly filteredSubBatchesForFilter = computed(() => {
    const bId = this.filterBatchId();
    return bId
      ? this.subBatches().filter((s) => s.batchId === bId)
      : this.subBatches();
  });

  ngOnInit(): void {
    this.loadInitialData();
  }

  assignSubBatchOptions(): AdminSubBatch[] {
    return this.subBatches().filter((s) => s.batchId === this.assignForm.batchId);
  }

  currentAssignmentFor(participantId: string): AdminAssignment | undefined {
    return this.currentAssignments().find((a) => a.participantId === participantId);
  }

  loadInitialData(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.adminApi.listBatches({ limit: 100 }),
      subBatches: this.adminApi.listSubBatches({ limit: 100 }),
      participants: this.adminApi.listParticipants({ limit: 100 }),
      assignments: this.adminApi.listAssignments({ isCurrent: true, limit: 100 }),
    }).subscribe({
      next: ({ batches, subBatches, participants, assignments }) => {
        this.batches.set(batches.items);
        this.subBatches.set(subBatches.items);
        this.participants.set(participants.items);
        this.currentAssignments.set(assignments.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal memuat data peserta dan penugasan.'),
        );
        this.loading.set(false);
      },
    });
  }

  loadParticipants(): void {
    this.loading.set(true);
    this.adminApi
      .listParticipants({
        limit: 100,
        search: this.filterSearch().trim() || undefined,
        status: this.filterStatus() || undefined,
        batchId: this.filterBatchId() || undefined,
        subBatchId: this.filterSubBatchId() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.participants.set(res.items);
          this.loading.set(false);
        },
        error: (err) => {
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal memfilter peserta.'));
          this.loading.set(false);
        },
      });
  }

  openCreateModal(): void {
    this.createForm = {
      participantCode: '',
      fullName: '',
      department: '',
      email: '',
      phone: '',
      customPin: '',
      issuePin: true,
    };
    this.showCreateForm.set(true);
  }

  submitCreateParticipant(): void {
    this.saving.set(true);
    this.errorMessage.set(null);

    const customPin = this.createForm.customPin.trim();
    this.adminApi
      .createParticipant({
        participantCode: this.createForm.participantCode.trim().toUpperCase(),
        fullName: this.createForm.fullName.trim(),
        department: nullIfBlank(this.createForm.department),
        email: nullIfBlank(this.createForm.email),
        phone: nullIfBlank(this.createForm.phone),
        issuePin: this.createForm.issuePin,
        ...(customPin ? { customPin } : {}),
      })
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          this.showCreateForm.set(false);
          this.feedbackMessage.set(
            `Peserta ${res.participant.participantCode} berhasil dibuat.`,
          );
          if (res.issuedPin) {
            this.issuedPinBanner.set({
              participantCode: res.participant.participantCode,
              issuedPin: res.issuedPin,
            });
          }
          this.loadParticipants();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(formatApiErrorMessage(err, 'Gagal menambahkan peserta.'));
        },
      });
  }

  toggleParticipantStatus(p: AdminParticipant): void {
    const nextStatus: ParticipantStatus =
      p.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.adminApi.updateParticipant(p.id, { status: nextStatus }).subscribe({
      next: (updated) => {
        this.participants.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item)),
        );
        this.feedbackMessage.set(
          `Status ${updated.participantCode} diubah menjadi ${updated.status}.`,
        );
      },
      error: (err) =>
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengubah status peserta.'),
        ),
    });
  }

  resetPin(p: AdminParticipant): void {
    this.errorMessage.set(null);
    this.adminApi.resetParticipantPin(p.id).subscribe({
      next: (res) => {
        this.issuedPinBanner.set({
          participantCode: res.participantCode,
          issuedPin: res.issuedPin,
        });
        this.feedbackMessage.set(
          `PIN peserta ${res.participantCode} berhasil direset.`,
        );
        this.loadParticipants();
      },
      error: (err) =>
        this.errorMessage.set(formatApiErrorMessage(err, 'Gagal mereset PIN peserta.')),
    });
  }

  openAssignPanel(p: AdminParticipant): void {
    const curr = this.currentAssignmentFor(p.id);
    this.assignTarget.set(p);
    this.assignForm = {
      batchId: curr?.batchId ?? this.batches()[0]?.id ?? '',
      subBatchId: curr?.subBatchId ?? '',
      notes: '',
    };
  }

  submitAssignment(): void {
    const target = this.assignTarget();
    if (!target) return;

    this.saving.set(true);
    this.errorMessage.set(null);

    this.adminApi
      .assignParticipant({
        participantId: target.id,
        batchId: this.assignForm.batchId,
        subBatchId: this.assignForm.subBatchId,
        notes: nullIfBlank(this.assignForm.notes),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.assignTarget.set(null);
          this.feedbackMessage.set(
            `Penugasan peserta ${target.participantCode} berhasil disimpan.`,
          );
          this.refreshAssignments();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMessage.set(
            formatApiErrorMessage(err, 'Gagal menyimpan penugasan peserta.'),
          );
        },
      });
  }

  openHistoryPanel(p: AdminParticipant): void {
    this.historyTarget.set(p);
    this.adminApi.getParticipantAssignmentHistory(p.id).subscribe({
      next: (list) => this.assignmentHistory.set(list),
      error: (err) =>
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal mengambil riwayat penugasan.'),
        ),
    });
  }

  cancelAssignment(assignmentId: string, participantId: string): void {
    this.adminApi.cancelAssignment(assignmentId).subscribe({
      next: () => {
        this.feedbackMessage.set('Penugasan aktif dibatalkan.');
        this.refreshAssignments();
        const hp = this.historyTarget();
        if (hp && hp.id === participantId) {
          this.openHistoryPanel(hp);
        }
      },
      error: (err) =>
        this.errorMessage.set(
          formatApiErrorMessage(err, 'Gagal membatalkan penugasan.'),
        ),
    });
  }

  private refreshAssignments(): void {
    this.adminApi.listAssignments({ isCurrent: true, limit: 100 }).subscribe({
      next: (res) => this.currentAssignments.set(res.items),
    });
  }
}
