import { Component, effect, inject, input, output } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  BatchItem,
  BatchStatus,
  CreateBatchRequest,
} from '../../../core/models/batch.models';
import { suggestRundownSource } from '../rundown-helpers';

function timeRangeValidator(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startTime')?.value as string | undefined;
  const end = group.get('endTime')?.value as string | undefined;
  if (!start || !end) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
    return null;
  }
  return start < end ? null : { timeRangeInvalid: true };
}

@Component({
  selector: 'app-batch-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid gap-3.5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label
            for="batch-code"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Kode Batch
          </label>
          <input
            id="batch-code"
            type="text"
            formControlName="code"
            placeholder="BATCH-01"
            class="font-mono-tabular mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-semibold uppercase text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          />
          @if (form.controls.code.touched && form.controls.code.invalid) {
            <small class="mt-1 block text-xs font-medium text-[#B3121D]">
              Kode batch wajib diisi (maks. 40 karakter).
            </small>
          }
        </div>

        <div>
          <label
            for="batch-status"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Status
          </label>
          <select
            id="batch-status"
            formControlName="status"
            class="mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          >
            <option value="open">Dibuka</option>
            <option value="draft">Draf</option>
            <option value="closed">Ditutup</option>
          </select>
        </div>
      </div>

      <div>
        <label
          for="batch-name"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Nama Batch
        </label>
        <input
          id="batch-name"
          type="text"
          formControlName="name"
          placeholder="Batch 1 — Sesi Pagi"
          class="mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
        />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <small class="mt-1 block text-xs font-medium text-[#B3121D]">
            Nama batch wajib diisi (maks. 120 karakter).
          </small>
        }
      </div>

      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div>
          <label
            for="batch-date"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Tanggal
          </label>
          <input
            id="batch-date"
            type="date"
            formControlName="visitDate"
            class="font-mono-tabular mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          />
          @if (form.controls.visitDate.touched && form.controls.visitDate.invalid) {
            <small class="mt-1 block text-xs font-medium text-[#B3121D]">
              Tanggal kunjungan wajib diisi.
            </small>
          }
        </div>

        <div>
          <label
            for="batch-start"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Mulai (24 Jam)
          </label>
          <div class="relative mt-1">
            <input
              id="batch-start"
              type="text"
              inputmode="numeric"
              maxlength="5"
              placeholder="08:00"
              formControlName="startTime"
              class="font-mono-tabular h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] pl-3 pr-11 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
            />
            <span class="font-mono-tabular pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#5C636A]">
              WIB
            </span>
          </div>
          @if (form.controls.startTime.touched && form.controls.startTime.invalid) {
            <small class="mt-1 block text-xs font-medium text-[#B3121D]">
              Format HH:mm (00:00–23:59)
            </small>
          }
        </div>

        <div>
          <label
            for="batch-end"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Selesai (24 Jam)
          </label>
          <div class="relative mt-1">
            <input
              id="batch-end"
              type="text"
              inputmode="numeric"
              maxlength="5"
              placeholder="12:00"
              formControlName="endTime"
              class="font-mono-tabular h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] pl-3 pr-11 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
            />
            <span class="font-mono-tabular pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-[#5C636A]">
              WIB
            </span>
          </div>
          @if (form.controls.endTime.touched && form.controls.endTime.invalid) {
            <small class="mt-1 block text-xs font-medium text-[#B3121D]">
              Format HH:mm (00:00–23:59)
            </small>
          }
        </div>
      </div>

      @if (form.hasError('timeRangeInvalid') && (form.controls.startTime.touched || form.controls.endTime.touched)) {
        <p class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3 py-2 text-xs font-semibold text-[#B3121D]" role="alert">
          Jam selesai harus lebih besar dari jam mulai.
        </p>
      }

      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label
            for="batch-quota"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Kuota Peserta
          </label>
          <input
            id="batch-quota"
            type="number"
            min="1"
            max="5000"
            formControlName="quota"
            class="font-mono-tabular mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-semibold text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          />
          @if (form.controls.quota.touched && form.controls.quota.invalid) {
            <small class="mt-1 block text-xs font-medium text-[#B3121D]">
              Kuota harus antara 1 sampai 5000 peserta.
            </small>
          }
        </div>

        <div>
          <label
            for="batch-location"
            class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
          >
            Lokasi
          </label>
          <input
            id="batch-location"
            type="text"
            formControlName="location"
            placeholder="ADM Engine Plant"
            class="mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
          />
        </div>
      </div>

      <div>
        <label
          for="batch-copy-source"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Salin Rundown dari Batch (Opsional)
        </label>
        <select
          id="batch-copy-source"
          formControlName="sourceBatchId"
          (change)="sourceManuallyChanged = true"
          class="mt-1 h-11 w-full rounded-xl border border-black/15 bg-[#F7F8F5] px-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
        >
          <option [ngValue]="null">Tidak usah salin (mulai kosong)</option>
          @for (b of existingBatches(); track b.id) {
            <option [ngValue]="b.id">{{ b.code }} — {{ b.name }}</option>
          }
        </select>
      </div>

      <div>
        <label
          for="batch-notes"
          class="font-mono-tabular block text-[11px] font-bold uppercase tracking-wider text-[#5C636A]"
        >
          Catatan (Opsional)
        </label>
        <textarea
          id="batch-notes"
          rows="2"
          formControlName="notes"
          placeholder="Titik kumpul Lobby Utama..."
          class="mt-1 w-full rounded-xl border border-black/15 bg-[#F7F8F5] p-3 text-sm font-medium text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
        ></textarea>
      </div>

      @if (errorMessage()) {
        <p
          class="rounded-xl border border-[#D91E2A]/30 bg-[#D91E2A]/10 px-3.5 py-2.5 text-xs font-semibold text-[#B3121D]"
          role="alert"
        >
          {{ errorMessage() }}
        </p>
      }

      <div class="mt-1 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          class="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-black/10 bg-[#F7F8F5] px-4 text-xs font-bold text-[#14171A] active:scale-[0.97]"
          (click)="cancelled.emit()"
        >
          Batal
        </button>
        <button
          type="submit"
          [disabled]="saving()"
          class="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#D91E2A] px-4 text-xs font-bold text-white transition-all hover:brightness-95 active:scale-[0.97] disabled:opacity-60"
        >
          {{ saving() ? 'Menyimpan...' : 'Simpan Batch' }}
        </button>
      </div>
    </form>
  `,
})
export class BatchFormComponent {
  private readonly fb = inject(FormBuilder);

  readonly existingBatches = input<BatchItem[]>([]);
  readonly saving = input<boolean>(false);
  readonly errorMessage = input<string | null>(null);
  readonly submitted = output<{
    payload: CreateBatchRequest;
    sourceBatchId: number | null;
  }>();
  readonly cancelled = output<void>();

  sourceManuallyChanged = false;

  readonly form = this.fb.nonNullable.group(
    {
      code: ['', [Validators.required, Validators.maxLength(40)]],
      name: ['', [Validators.required, Validators.maxLength(120)]],
      visitDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
      startTime: [
        '08:00',
        [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)],
      ],
      endTime: [
        '12:00',
        [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)],
      ],
      quota: [50, [Validators.required, Validators.min(1), Validators.max(5000)]],
      location: ['ADM Engine Plant', [Validators.maxLength(120)]],
      status: ['open' as BatchStatus, [Validators.required]],
      sourceBatchId: [null as number | null],
      notes: ['', [Validators.maxLength(255)]],
    },
    { validators: timeRangeValidator },
  );

  constructor() {
    this.form.controls.code.valueChanges.subscribe((code) => {
      if (this.sourceManuallyChanged) return;
      const suggested = suggestRundownSource(code, this.existingBatches());
      this.form.controls.sourceBatchId.setValue(suggested, { emitEvent: false });
    });

    effect(() => {
      const list = this.existingBatches();
      if (!this.sourceManuallyChanged) {
        const suggested = suggestRundownSource(
          this.form.controls.code.value,
          list,
        );
        this.form.controls.sourceBatchId.setValue(suggested, {
          emitEvent: false,
        });
      }
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.submitted.emit({
      payload: {
        code: raw.code.trim().toUpperCase(),
        name: raw.name.trim(),
        visitDate: raw.visitDate,
        startTime: raw.startTime,
        endTime: raw.endTime,
        quota: Number(raw.quota),
        location: raw.location.trim() || 'ADM Engine Plant',
        status: raw.status,
        notes: raw.notes.trim() || undefined,
      },
      sourceBatchId: raw.sourceBatchId,
    });
  }
}
