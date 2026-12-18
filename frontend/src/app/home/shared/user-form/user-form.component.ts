import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BatchItem } from '../../../core/models/batch.models';
import {
  AllowedUserRole,
  CreateUserRequest,
  PlatformUserSummary,
  UpdateUserRequest,
  UserChildSummary,
} from '../../../core/models/rundown.models';

const AGE_RANGE_OPTIONS = [
  '1 - 5 Tahun',
  '6 - 10 Tahun',
  '11 - 15 Tahun',
  'Lebih Dari 15 Tahun',
] as const;

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid gap-4" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      @if (errorMessage()) {
        <p
          class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ errorMessage() }}
        </p>
      }

      <div class="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            for="uf-username"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            NPK / Username
          </label>
          <input
            id="uf-username"
            type="text"
            formControlName="username"
            placeholder="Contoh: 15080"
            class="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white disabled:opacity-60"
          />
          @if (form.controls.username.touched && form.controls.username.invalid) {
            <small class="mt-1 block text-[11px] font-medium text-[#B3121D]">
              NPK wajib diisi (maks. 50 karakter).
            </small>
          }
        </div>

        <div>
          <label
            for="uf-role"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Role
          </label>
          <select
            id="uf-role"
            formControlName="roleName"
            class="mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          >
            <option value="participant">Peserta (participant)</option>
            <option value="admin">Admin (admin)</option>
            <option value="panitia">Panitia (panitia)</option>
            @if (canAssignSuperAdmin()) {
              <option value="superadmin">Superadmin (superadmin)</option>
            }
          </select>
        </div>
      </div>

      <div>
        <label
          for="uf-name"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Nama Lengkap
        </label>
        <input
          id="uf-name"
          type="text"
          formControlName="name"
          placeholder="Nama karyawan / admin"
          class="mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white"
        />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <small class="mt-1 block text-[11px] font-medium text-[#B3121D]">
            Nama wajib diisi.
          </small>
        }
      </div>

      <div class="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            for="uf-wa"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            No. HP / WA
          </label>
          <input
            id="uf-wa"
            type="text"
            formControlName="wa"
            placeholder="628123456789"
            class="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white"
          />
        </div>

        <div>
          <label
            for="uf-family"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Status Keluarga
          </label>
          <input
            id="uf-family"
            type="text"
            formControlName="familyStatus"
            placeholder="K01 / K02 / T01"
            class="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium uppercase text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white"
          />
        </div>
      </div>

      <div>
        <label
          for="uf-batch"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Penugasan Batch
        </label>
        <select
          id="uf-batch"
          formControlName="batchId"
          class="mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
        >
          <option [ngValue]="null">Belum masuk batch</option>
          @for (batch of batches(); track batch.id) {
            <option [ngValue]="batch.id">
              {{ batch.code }} — {{ batch.name }}
            </option>
          }
        </select>
      </div>

      @if (isEditMode()) {
        <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#5C636A]">
              Data Anak ({{ childrenList().length }})
            </span>
            <button
              type="button"
              class="inline-flex h-7 items-center rounded-lg bg-[#14171A] px-2.5 text-[11px] font-bold text-white hover:brightness-95"
              (click)="addChild()"
            >
              + Tambah Anak
            </button>
          </div>

          @if (childrenList().length === 0) {
            <p class="mt-2.5 text-[11px] text-[#5C636A]">
              Belum ada data anak. Klik "+ Tambah Anak" jika perlu menambahkan.
            </p>
          } @else {
            <div class="mt-2.5 grid gap-2">
              @for (child of childrenList(); track $index; let idx = $index) {
                <div class="grid gap-2 rounded-xl border border-black/10 bg-white p-2.5 sm:grid-cols-[1fr_160px_auto]">
                  <input
                    type="text"
                    [value]="child.name"
                    (input)="updateChildField(idx, 'name', $any($event.target).value)"
                    [placeholder]="'Nama Anak ' + (idx + 1)"
                    maxlength="150"
                    class="h-9 rounded-lg border border-black/15 bg-[#F7F8F5] px-2.5 text-xs font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
                  />
                  <select
                    [value]="child.ageRange"
                    (change)="updateChildField(idx, 'ageRange', $any($event.target).value)"
                    aria-label="Range umur anak"
                    class="h-9 rounded-lg border border-black/15 bg-[#F7F8F5] px-2 text-xs font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
                  >
                    @for (opt of ageRangeOptions; track opt) {
                      <option [value]="opt">{{ opt }}</option>
                    }
                  </select>
                  <button
                    type="button"
                    class="inline-flex h-9 items-center justify-center rounded-lg border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-2.5 text-[11px] font-bold text-[#B3121D] hover:bg-[#D91E2A]/15"
                    (click)="removeChild(idx)"
                  >
                    Hapus
                  </button>
                </div>
              }
            </div>
          }
        </div>
      }

      @if (!isEditMode()) {
        <div>
          <label
            for="uf-password"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Password Awal (Opsional)
          </label>
          <input
            id="uf-password"
            type="password"
            formControlName="password"
            placeholder="Kosongkan untuk default: FamilyKEP"
            class="mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white"
          />
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <small class="mt-1 block text-[11px] font-medium text-[#B3121D]">
              Jika diisi, password minimal 8 karakter.
            </small>
          }
        </div>
      }

      <label class="flex cursor-pointer items-center gap-2.5 rounded-xl border border-black/10 bg-[#F7F8F5] px-3.5 py-2.5">
        <input
          type="checkbox"
          formControlName="isActive"
          class="h-4 w-4 rounded border-black/20 text-[#D91E2A] focus:ring-[#D91E2A]"
        />
        <span class="text-xs font-semibold text-[#14171A]">
          Akun aktif dan diizinkan login
        </span>
      </label>

      @if (user(); as currentUser) {
        <div class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-xs font-bold text-[#14171A]">Reset Password</p>
              <p class="text-[11px] text-[#5C636A]">
                Kembalikan password ke <code class="font-mono-tabular font-semibold">FamilyKEP</code> dan paksa ganti saat login.
              </p>
            </div>
            @if (!confirmResetPassword()) {
              <button
                type="button"
                [disabled]="saving()"
                class="inline-flex h-9 items-center rounded-lg border border-black/15 bg-white px-3 text-xs font-semibold text-[#14171A] transition-colors hover:border-[#D91E2A] hover:text-[#B3121D] disabled:opacity-50"
                (click)="confirmResetPassword.set(true)"
              >
                Reset Password
              </button>
            } @else {
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  [disabled]="saving()"
                  class="inline-flex h-9 items-center rounded-lg border border-black/15 bg-white px-3 text-xs font-semibold text-[#5C636A] transition-colors hover:text-[#14171A] disabled:opacity-50"
                  (click)="confirmResetPassword.set(false)"
                >
                  Batal
                </button>
                <button
                  type="button"
                  [disabled]="saving()"
                  class="inline-flex h-9 items-center rounded-lg bg-[#D91E2A] px-3 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] disabled:opacity-50"
                  (click)="confirmReset(currentUser)"
                >
                  Ya, Reset Password
                </button>
              </div>
            }
          </div>
          @if (confirmResetPassword()) {
            <p class="mt-2.5 rounded-lg border border-[#D91E2A]/25 bg-[#D91E2A]/10 px-3 py-2 text-[11px] font-semibold text-[#B3121D]">
              Konfirmasi: password akun {{ currentUser.username }} akan direset ke FamilyKEP dan seluruh sesi aktifnya akan dicabut.
            </p>
          }
        </div>
      }

      <div class="mt-1 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center rounded-xl border border-black/15 bg-white px-4 text-xs font-bold text-[#14171A] transition-colors hover:bg-[#F7F8F5]"
          (click)="cancelled.emit()"
        >
          Batal
        </button>
        <button
          type="submit"
          [disabled]="saving()"
          class="inline-flex h-10 items-center justify-center rounded-xl bg-[#D91E2A] px-5 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] disabled:opacity-50"
        >
          {{ saving() ? 'Menyimpan...' : isEditMode() ? 'Simpan Perubahan' : 'Buat User' }}
        </button>
      </div>
    </form>
  `,
})
export class UserFormComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly user = input<PlatformUserSummary | null>(null);
  readonly batches = input<BatchItem[]>([]);
  readonly canAssignSuperAdmin = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly createSubmitted = output<CreateUserRequest>();
  readonly updateSubmitted = output<{ id: number; payload: UpdateUserRequest }>();
  readonly resetPasswordRequested = output<PlatformUserSummary>();
  readonly cancelled = output<void>();

  readonly isEditMode = computed(() => this.user() !== null);
  readonly confirmResetPassword = signal<boolean>(false);
  readonly ageRangeOptions = AGE_RANGE_OPTIONS;
  readonly childrenList = signal<UserChildSummary[]>([]);

  readonly form = this.formBuilder.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(150)]],
    wa: ['', [Validators.maxLength(30)]],
    familyStatus: ['', [Validators.maxLength(40)]],
    roleName: ['participant' as AllowedUserRole, [Validators.required]],
    batchId: [null as number | null],
    password: ['', [Validators.minLength(8), Validators.maxLength(100)]],
    isActive: [true],
  });

  constructor() {
    effect(() => {
      const target = this.user();
      this.confirmResetPassword.set(false);
      if (target) {
        this.form.reset({
          username: target.username,
          name: target.name,
          wa: target.wa ?? '',
          familyStatus: target.familyStatus ?? '',
          roleName: target.role.toLowerCase() as AllowedUserRole,
          batchId: target.batchId ?? null,
          password: '',
          isActive: target.isActive,
        });
        this.childrenList.set(
          (target.children ?? []).map((c) => ({
            name: c.name,
            ageRange: c.ageRange,
          })),
        );
        this.form.controls.username.disable({ emitEvent: false });
      } else {
        this.form.reset({
          username: '',
          name: '',
          wa: '',
          familyStatus: '',
          roleName: 'participant',
          batchId: null,
          password: '',
          isActive: true,
        });
        this.childrenList.set([]);
        this.form.controls.username.enable({ emitEvent: false });
      }
    });
  }

  addChild(): void {
    this.childrenList.update((list) => [
      ...list,
      { name: '', ageRange: '6 - 10 Tahun' },
    ]);
  }

  removeChild(index: number): void {
    this.childrenList.update((list) => list.filter((_, i) => i !== index));
  }

  updateChildField(
    index: number,
    field: 'name' | 'ageRange',
    value: string,
  ): void {
    this.childrenList.update((list) =>
      list.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  }

  confirmReset(user: PlatformUserSummary): void {
    this.confirmResetPassword.set(false);
    this.resetPasswordRequested.emit(user);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const target = this.user();
    if (target) {
      this.updateSubmitted.emit({
        id: target.id,
        payload: {
          name: (raw.name ?? '').trim(),
          wa: (raw.wa ?? '').trim() || null,
          familyStatus: (raw.familyStatus ?? '').trim().toUpperCase() || null,
          roleName: raw.roleName ?? 'participant',
          batchId: raw.batchId ?? null,
          isActive: raw.isActive ?? true,
          children: this.childrenList().map((c, idx) => ({
            name: c.name.trim() || `Anak ${idx + 1}`,
            ageRange: c.ageRange || '6 - 10 Tahun',
          })),
        },
      });
      return;
    }

    const trimmedPassword = (raw.password ?? '').trim();
    this.createSubmitted.emit({
      username: (raw.username ?? '').trim(),
      name: (raw.name ?? '').trim(),
      wa: (raw.wa ?? '').trim() || undefined,
      familyStatus: (raw.familyStatus ?? '').trim().toUpperCase() || undefined,
      roleName: raw.roleName ?? 'participant',
      batchId: raw.batchId ?? null,
      password: trimmedPassword || undefined,
      isActive: raw.isActive ?? true,
    });
  }
}
