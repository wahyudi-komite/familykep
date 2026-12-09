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
import {
  CreateRoleRequest,
  RolePermissionItem,
  RoleSummary,
  UpdateRoleRequest,
} from '../../../core/models/role.models';

@Component({
  selector: 'app-role-form',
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

      <div>
        <label
          for="rf-name"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Nama Role
        </label>
        <input
          id="rf-name"
          type="text"
          formControlName="name"
          placeholder="Contoh: scanner"
          class="font-mono-tabular mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium lowercase text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white disabled:opacity-60"
        />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <small class="mt-1 block text-[11px] font-medium text-[#B3121D]">
            Nama role wajib diisi (maks. 50 karakter).
          </small>
        }
      </div>

      <div>
        <label
          for="rf-description"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Deskripsi
        </label>
        <input
          id="rf-description"
          type="text"
          formControlName="description"
          placeholder="Ringkasan hak akses role ini"
          class="mt-1 h-10 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none placeholder:text-[#5C636A]/60 focus:border-[#D91E2A] focus:bg-white disabled:opacity-60"
        />
      </div>

      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#5C636A]">
            Permissions ({{ selectedPermissionIds().length }}/{{ permissions().length }})
          </span>
          @if (isSuperAdminRole()) {
            <span class="font-mono-tabular text-[10px] font-semibold text-[#5C636A]">
              TERKUNCI (SEMUA IZIN)
            </span>
          }
        </div>

        <div class="mt-2 grid max-h-64 gap-2 overflow-y-auto rounded-xl border border-black/10 bg-[#F7F8F5] p-3">
          @for (perm of permissions(); track perm.id) {
            <label
              class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-black/10 bg-white px-3 py-2 transition-colors hover:border-black/25"
              [class.opacity-60]="!canEdit() || isSuperAdminRole()"
            >
              <input
                type="checkbox"
                class="mt-0.5 h-4 w-4 rounded border-black/20 text-[#D91E2A] focus:ring-[#D91E2A]"
                [checked]="isSuperAdminRole() || isPermissionSelected(perm.id)"
                [disabled]="!canEdit() || isSuperAdminRole()"
                (change)="togglePermission(perm.id)"
              />
              <span class="min-w-0">
                <span class="font-mono-tabular block text-xs font-bold text-[#14171A]">
                  {{ perm.name }}
                </span>
                @if (perm.description) {
                  <span class="block text-[11px] text-[#5C636A]">
                    {{ perm.description }}
                  </span>
                }
              </span>
            </label>
          } @empty {
            <p class="py-3 text-center text-xs text-[#5C636A]">
              Memuat daftar permission...
            </p>
          }
        </div>
      </div>

      @if (role(); as currentRole) {
        @if (!currentRole.isSystem && canEdit()) {
          <div class="rounded-xl border border-[#D91E2A]/25 bg-[#D91E2A]/5 p-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-xs font-bold text-[#B3121D]">Hapus Role Kustom</p>
                <p class="text-[11px] text-[#5C636A]">
                  Hanya dapat dihapus jika tidak ada user yang memakai role ini.
                </p>
              </div>
              <button
                type="button"
                [disabled]="saving() || currentRole.userCount > 0"
                class="inline-flex h-9 items-center rounded-lg border border-[#D91E2A]/35 bg-white px-3 text-xs font-bold text-[#B3121D] transition-colors hover:bg-[#D91E2A] hover:text-white disabled:opacity-50"
                (click)="deleteRequested.emit(currentRole)"
              >
                {{ confirmDelete() ? 'Konfirmasi Hapus?' : 'Hapus Role' }}
              </button>
            </div>
          </div>
        }
      }

      <div class="mt-1 flex items-center justify-end gap-2.5">
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center rounded-xl border border-black/15 bg-white px-4 text-xs font-bold text-[#14171A] transition-colors hover:bg-[#F7F8F5]"
          (click)="cancelled.emit()"
        >
          {{ canEdit() ? 'Batal' : 'Tutup' }}
        </button>
        @if (canEdit() && !isSuperAdminRole()) {
          <button
            type="submit"
            [disabled]="saving()"
            class="inline-flex h-10 items-center justify-center rounded-xl bg-[#D91E2A] px-5 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.98] disabled:opacity-50"
          >
            {{ saving() ? 'Menyimpan...' : isEditMode() ? 'Simpan Perubahan' : 'Buat Role' }}
          </button>
        }
      </div>
    </form>
  `,
})
export class RoleFormComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly role = input<RoleSummary | null>(null);
  readonly permissions = input<RolePermissionItem[]>([]);
  readonly canEdit = input<boolean>(false);
  readonly saving = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);

  readonly createSubmitted = output<CreateRoleRequest>();
  readonly updateSubmitted = output<{ id: number; payload: UpdateRoleRequest }>();
  readonly deleteRequested = output<RoleSummary>();
  readonly cancelled = output<void>();

  readonly selectedPermissionIds = signal<number[]>([]);
  readonly confirmDelete = signal<boolean>(false);

  readonly isEditMode = computed(() => this.role() !== null);
  readonly isSuperAdminRole = computed(
    () => this.role()?.name.toLowerCase() === 'superadmin',
  );

  readonly form = this.formBuilder.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    description: ['', [Validators.maxLength(255)]],
  });

  constructor() {
    effect(() => {
      const target = this.role();
      const editable = this.canEdit();
      this.confirmDelete.set(false);

      if (target) {
        this.form.reset({
          name: target.name,
          description: target.description ?? '',
        });
        this.form.controls.name.disable({ emitEvent: false });
        if (!editable || target.name.toLowerCase() === 'superadmin') {
          this.form.controls.description.disable({ emitEvent: false });
        } else {
          this.form.controls.description.enable({ emitEvent: false });
        }
        this.selectedPermissionIds.set(target.permissions.map((p) => p.id));
      } else {
        this.form.reset({ name: '', description: '' });
        this.form.controls.name.enable({ emitEvent: false });
        this.form.controls.description.enable({ emitEvent: false });
        this.selectedPermissionIds.set([]);
      }
    });
  }

  isPermissionSelected(id: number): boolean {
    return this.selectedPermissionIds().includes(id);
  }

  togglePermission(id: number): void {
    this.selectedPermissionIds.update((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }

  submit(): void {
    if (!this.canEdit() || this.isSuperAdminRole()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const target = this.role();
    if (target) {
      this.updateSubmitted.emit({
        id: target.id,
        payload: {
          description: (raw.description ?? '').trim() || null,
          permissionIds: this.selectedPermissionIds(),
        },
      });
      return;
    }

    this.createSubmitted.emit({
      name: (raw.name ?? '').trim().toLowerCase(),
      description: (raw.description ?? '').trim() || undefined,
      permissionIds: this.selectedPermissionIds(),
    });
  }
}
