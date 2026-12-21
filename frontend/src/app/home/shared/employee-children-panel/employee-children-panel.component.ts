import { Component, computed, inject, signal } from '@angular/core';
import { AppIconComponent } from '../../../shared/ui/icon/app-icon.component';
import { HomeDashboardStateService } from '../../state/home-dashboard-state.service';

export interface EmployeeChildRow {
  id: number;
  childOrder: number;
  childName: string;
  ageRange: string;
  isAdultPortion: boolean;
  parentUsername: string;
  parentName: string;
  batchId: number | null;
  batchCode: string | null;
}

export type ChildSortKey =
  | 'childName'
  | 'ageRange'
  | 'isAdultPortion'
  | 'parentName'
  | 'batchCode';

const AGE_RANGE_ORDER: Record<string, number> = {
  'kurang dari 1 tahun': 1,
  '1 - 5 tahun': 2,
  '6 - 10 tahun': 3,
  '11 - 15 tahun': 4,
  'lebih dari 15 tahun': 5,
};

function getAgeRangeRank(ageRange: string): number {
  return AGE_RANGE_ORDER[ageRange.trim().toLowerCase()] ?? 99;
}

@Component({
  selector: 'app-employee-children-panel',
  imports: [AppIconComponent],
  template: `
    <section class="grid min-w-0 gap-4">
      <!-- Header & Filters -->
      <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="text-base font-bold tracking-tight text-[#14171A]">
              Daftar Anak Karyawan
            </h2>
            <p class="text-xs text-[#5C636A]">
              Seluruh daftar nama anak, range umur, kategori porsi, dan data karyawan orang tua.
            </p>
          </div>

          <div class="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div class="relative min-w-[180px] flex-1 sm:w-56 sm:flex-none">
              <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5C636A]">
                <app-icon name="search" [size]="15" />
              </span>
              <input
                type="search"
                aria-label="Cari nama anak, karyawan, atau NPK"
                [value]="searchQuery()"
                (input)="searchQuery.set($any($event.target).value)"
                placeholder="Cari anak / NPK / karyawan..."
                class="h-9 w-full rounded-xl border border-black/10 bg-[#F7F8F5] pl-9 pr-3 text-xs font-medium text-[#14171A] outline-none placeholder:text-[#5C636A] focus:border-[#D91E2A] focus:bg-white"
              />
            </div>

            <select
              aria-label="Filter batch anak karyawan"
              [value]="'' + batchFilter()"
              (change)="onBatchFilterChange($any($event.target).value)"
              class="h-9 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
            >
              <option value="all">Semua Batch</option>
              @for (b of state.batches(); track b.id) {
                <option [value]="'' + b.id">{{ b.code }}</option>
              }
            </select>

            <select
              aria-label="Filter kategori porsi anak"
              [value]="portionFilter()"
              (change)="portionFilter.set($any($event.target).value)"
              class="h-9 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A] focus:bg-white"
            >
              <option value="all">Semua Kategori</option>
              <option value="kid">Paket Anak (≤10 thn)</option>
              <option value="adult">Porsi Dewasa (&gt;10 thn)</option>
            </select>

            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-black/10 bg-[#F7F8F5] px-3 text-xs font-semibold text-[#14171A] hover:border-black/25"
              [disabled]="state.usersLoading()"
              (click)="state.loadUsers()"
            >
              <app-icon name="refresh" [size]="14" />
              <span>{{ state.usersLoading() ? 'Memuat...' : 'Refresh' }}</span>
            </button>

            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#14171A] px-3.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              [disabled]="filteredChildren().length === 0 || exporting()"
              (click)="exportExcel()"
            >
              <app-icon name="file-text" [size]="14" />
              <span>{{ exporting() ? 'Mengekspor...' : 'Export Excel' }}</span>
            </button>
          </div>
        </div>

        <!-- Summary Strip -->
        <div class="mt-4 grid grid-cols-3 gap-2.5">
          <div class="rounded-xl border border-black/10 bg-[#F7F8F5] px-3.5 py-2.5">
            <span class="font-mono-tabular block text-[10px] font-bold uppercase text-[#5C636A]">
              Total Anak
            </span>
            <span class="font-mono-tabular text-xl font-extrabold text-[#14171A]">
              {{ filteredChildren().length }}
            </span>
          </div>
          <div class="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
            <span class="font-mono-tabular block text-[10px] font-bold uppercase text-amber-900">
              Paket Anak (≤10 thn)
            </span>
            <span class="font-mono-tabular text-xl font-extrabold text-amber-950">
              {{ kidCount() }}
            </span>
          </div>
          <div class="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5">
            <span class="font-mono-tabular block text-[10px] font-bold uppercase text-sky-900">
              Porsi Dewasa (&gt;10 thn)
            </span>
            <span class="font-mono-tabular text-xl font-extrabold text-sky-950">
              {{ adultCount() }}
            </span>
          </div>
        </div>
      </article>

      <!-- List / Table -->
      <article class="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
        @if (state.usersLoading() && state.users().length === 0) {
          <div class="p-8 text-center text-xs text-[#5C636A]">
            Memuat data anak karyawan...
          </div>
        } @else if (filteredChildren().length === 0) {
          <p class="rounded-xl border border-dashed border-black/15 bg-[#F7F8F5] px-4 py-8 text-center text-xs text-[#5C636A]">
            Tidak ada data anak yang cocok dengan filter.
          </p>
        } @else {
          <!-- Mobile Cards -->
          <ul class="grid list-none gap-2.5 p-0 sm:hidden">
            @for (item of paginatedChildren(); track item.id) {
              <li class="rounded-xl border border-black/10 bg-[#F7F8F5] p-3.5 text-xs">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="font-bold text-[#14171A]">
                      {{ item.childName }}
                    </p>
                    <p class="font-mono-tabular mt-0.5 text-[11px] text-[#5C636A]">
                      Anak ke-{{ item.childOrder }} · {{ item.ageRange }}
                    </p>
                  </div>
                  <span
                    class="font-mono-tabular shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                    [class]="
                      item.isAdultPortion
                        ? 'bg-sky-100 text-sky-900'
                        : 'bg-amber-100 text-amber-900'
                    "
                  >
                    {{ item.isAdultPortion ? 'Dewasa' : 'Anak' }}
                  </span>
                </div>
                <div class="mt-2 flex items-center justify-between gap-2 border-t border-black/10 pt-2 text-[11px] text-[#5C636A]">
                  <span class="truncate font-medium text-[#14171A]">
                    {{ item.parentUsername }} · {{ item.parentName }}
                  </span>
                  <span class="font-mono-tabular shrink-0 font-semibold">
                    {{ item.batchCode || '-' }}
                  </span>
                </div>
              </li>
            }
          </ul>

          <!-- Desktop Table -->
          <div class="hidden overflow-x-auto rounded-xl border border-black/10 sm:block">
            <table class="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead class="border-b border-black/10 bg-[#F7F8F5]">
                <tr>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">#</th>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 transition-colors hover:text-[#14171A]"
                      (click)="toggleSort('childName')"
                    >
                      <span>Nama Anak</span>
                      <span class="text-[10px]">{{ sortIcon('childName') }}</span>
                    </button>
                  </th>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 transition-colors hover:text-[#14171A]"
                      (click)="toggleSort('ageRange')"
                    >
                      <span>Range Umur</span>
                      <span class="text-[10px]">{{ sortIcon('ageRange') }}</span>
                    </button>
                  </th>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 transition-colors hover:text-[#14171A]"
                      (click)="toggleSort('isAdultPortion')"
                    >
                      <span>Kategori Porsi</span>
                      <span class="text-[10px]">{{ sortIcon('isAdultPortion') }}</span>
                    </button>
                  </th>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 transition-colors hover:text-[#14171A]"
                      (click)="toggleSort('parentName')"
                    >
                      <span>Karyawan (Orang Tua)</span>
                      <span class="text-[10px]">{{ sortIcon('parentName') }}</span>
                    </button>
                  </th>
                  <th class="px-3.5 py-2.5 font-semibold text-[#5C636A]">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1 transition-colors hover:text-[#14171A]"
                      (click)="toggleSort('batchCode')"
                    >
                      <span>Batch</span>
                      <span class="text-[10px]">{{ sortIcon('batchCode') }}</span>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody class="divide-y divide-black/10">
                @for (item of paginatedChildren(); track item.id; let idx = $index) {
                  <tr class="hover:bg-[#F7F8F5]/60">
                    <td class="font-mono-tabular px-3.5 py-2.5 text-[#5C636A]">
                      {{ pageStart() + idx }}
                    </td>
                    <td class="px-3.5 py-2.5 font-semibold text-[#14171A]">
                      {{ item.childName }}
                      <span class="ml-1 text-[11px] font-normal text-[#5C636A]">(Anak ke-{{ item.childOrder }})</span>
                    </td>
                    <td class="font-mono-tabular px-3.5 py-2.5 text-[#14171A]">
                      {{ item.ageRange }}
                    </td>
                    <td class="px-3.5 py-2.5">
                      <span
                        class="font-mono-tabular inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                        [class]="
                          item.isAdultPortion
                            ? 'bg-sky-100 text-sky-900'
                            : 'bg-amber-100 text-amber-900'
                        "
                      >
                        {{ item.isAdultPortion ? 'Porsi Dewasa (>10 thn)' : 'Paket Anak (≤10 thn)' }}
                      </span>
                    </td>
                    <td class="px-3.5 py-2.5 text-[#14171A]">
                      <span class="font-mono-tabular font-semibold">{{ item.parentUsername }}</span>
                      · {{ item.parentName }}
                    </td>
                    <td class="font-mono-tabular px-3.5 py-2.5 text-[#5C636A]">
                      {{ item.batchCode || '-' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C636A]">
            <div class="flex items-center gap-2">
              <span class="font-mono-tabular">
                Menampilkan <strong class="text-[#14171A]">{{ pageStart() }}–{{ pageEnd() }}</strong> dari <strong class="text-[#14171A]">{{ filteredChildren().length }}</strong> anak
              </span>
              <select
                aria-label="Jumlah anak per halaman"
                [value]="'' + pageSize()"
                (change)="setPageSize($any($event.target).value)"
                class="h-8 rounded-lg border border-black/10 bg-[#F7F8F5] px-2 text-xs font-semibold text-[#14171A] outline-none focus:border-[#D91E2A]"
              >
                <option value="10">10 / hal</option>
                <option value="15">15 / hal</option>
                <option value="25">25 / hal</option>
                <option value="50">50 / hal</option>
              </select>
            </div>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="inline-flex h-8 items-center rounded-lg border border-black/10 bg-[#F7F8F5] px-3 font-semibold text-[#14171A] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                [disabled]="currentPage() <= 1"
                (click)="setPage(currentPage() - 1)"
              >
                Sebelumnya
              </button>
              <span class="font-mono-tabular px-2 font-semibold text-[#14171A]">
                {{ currentPage() }} / {{ totalPages() }}
              </span>
              <button
                type="button"
                class="inline-flex h-8 items-center rounded-lg border border-black/10 bg-[#F7F8F5] px-3 font-semibold text-[#14171A] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                [disabled]="currentPage() >= totalPages()"
                (click)="setPage(currentPage() + 1)"
              >
                Berikutnya
              </button>
            </div>
          </div>
        }
      </article>
    </section>
  `,
})
export class EmployeeChildrenPanelComponent {
  readonly state = inject(HomeDashboardStateService);
  readonly searchQuery = signal<string>('');
  readonly batchFilter = signal<'all' | number>('all');
  readonly portionFilter = signal<'all' | 'kid' | 'adult'>('all');
  readonly sortKey = signal<ChildSortKey>('parentName');
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly page = signal<number>(1);
  readonly pageSize = signal<number>(10);
  readonly exporting = signal<boolean>(false);

  readonly allChildren = computed<EmployeeChildRow[]>(() => {
    const rows: EmployeeChildRow[] = [];
    for (const user of this.state.users()) {
      const children = user.children ?? [];
      children.forEach((child, idx) => {
        rows.push({
          id: child.id ?? rows.length + 1,
          childOrder: child.childOrder ?? idx + 1,
          childName: child.name.toUpperCase(),
          ageRange: child.ageRange,
          isAdultPortion: Boolean(child.isAdultPortion),
          parentUsername: user.username,
          parentName: user.name.toUpperCase(),
          batchId: user.batchId,
          batchCode: user.batchCode,
        });
      });
    }
    return rows;
  });

  readonly filteredChildren = computed<EmployeeChildRow[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const batch = this.batchFilter();
    const portion = this.portionFilter();
    const key = this.sortKey();
    const factor = this.sortDir() === 'asc' ? 1 : -1;

    const filtered = this.allChildren().filter((item) => {
      const matchBatch = batch === 'all' || item.batchId === batch;
      const matchPortion =
        portion === 'all' ||
        (portion === 'adult' ? item.isAdultPortion : !item.isAdultPortion);
      const matchQuery =
        !q ||
        item.childName.toLowerCase().includes(q) ||
        item.parentUsername.toLowerCase().includes(q) ||
        item.parentName.toLowerCase().includes(q) ||
        item.ageRange.toLowerCase().includes(q) ||
        (item.batchCode ?? '').toLowerCase().includes(q);
      return matchBatch && matchPortion && matchQuery;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (key === 'ageRange') {
        cmp = getAgeRangeRank(a.ageRange) - getAgeRangeRank(b.ageRange);
        if (cmp === 0) {
          cmp = a.ageRange.localeCompare(b.ageRange, 'id', { numeric: true });
        }
      } else if (key === 'isAdultPortion') {
        cmp = Number(a.isAdultPortion) - Number(b.isAdultPortion);
      } else if (key === 'batchCode') {
        cmp = (a.batchCode ?? '').localeCompare(b.batchCode ?? '', 'id', {
          numeric: true,
        });
      } else if (key === 'parentName') {
        cmp = a.parentName.localeCompare(b.parentName, 'id', { numeric: true });
        if (cmp === 0) {
          cmp = a.childOrder - b.childOrder;
        }
      } else {
        cmp = a.childName.localeCompare(b.childName, 'id', { numeric: true });
      }
      return cmp * factor;
    });
  });

  readonly kidCount = computed(
    () => this.filteredChildren().filter((c) => !c.isAdultPortion).length,
  );

  readonly adultCount = computed(
    () => this.filteredChildren().filter((c) => c.isAdultPortion).length,
  );

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredChildren().length / this.pageSize())),
  );

  readonly currentPage = computed(() =>
    Math.min(Math.max(1, this.page()), this.totalPages()),
  );

  readonly paginatedChildren = computed<EmployeeChildRow[]>(() => {
    const p = this.currentPage();
    const size = this.pageSize();
    return this.filteredChildren().slice((p - 1) * size, p * size);
  });

  readonly pageStart = computed(() =>
    this.filteredChildren().length === 0
      ? 0
      : (this.currentPage() - 1) * this.pageSize() + 1,
  );

  readonly pageEnd = computed(() =>
    Math.min(
      this.currentPage() * this.pageSize(),
      this.filteredChildren().length,
    ),
  );

  setPage(p: number): void {
    this.page.set(Math.min(Math.max(1, p), this.totalPages()));
  }

  setPageSize(raw: string): void {
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      this.pageSize.set(parsed);
      this.page.set(1);
    }
  }

  toggleSort(key: ChildSortKey): void {
    if (this.sortKey() === key) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
    }
  }

  sortIcon(key: ChildSortKey): string {
    if (this.sortKey() !== key) return '↕';
    return this.sortDir() === 'asc' ? '▲' : '▼';
  }

  onBatchFilterChange(raw: string): void {
    if (raw === 'all') {
      this.batchFilter.set('all');
      return;
    }
    const parsed = Number(raw);
    this.batchFilter.set(Number.isFinite(parsed) && parsed > 0 ? parsed : 'all');
  }

  async exportExcel(): Promise<void> {
    const rows = this.filteredChildren();
    if (!rows.length) return;

    this.exporting.set(true);
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const headerRow = [
        'No',
        'Nama Anak',
        'Anak Ke',
        'Range Umur',
        'Kategori Porsi',
        'NPK Karyawan',
        'Nama Karyawan',
        'Batch',
      ];
      const dataRows = rows.map((r, i) => [
        i + 1,
        r.childName,
        r.childOrder,
        r.ageRange,
        r.isAdultPortion
          ? 'Porsi Dewasa (>10 thn)'
          : 'Paket Anak (<=10 thn)',
        r.parentUsername,
        r.parentName,
        r.batchCode ?? '-',
      ]);
      const columnWidths = [5, 28, 9, 20, 24, 14, 26, 14];
      await writeXlsxFile([headerRow, ...dataRows], {
        sheet: 'Anak Karyawan',
        columns: columnWidths.map((width) => ({ width })),
      }).toFile(
        `anak-karyawan-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
    } finally {
      this.exporting.set(false);
    }
  }
}
