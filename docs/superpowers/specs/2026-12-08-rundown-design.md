# Desain — Rundown Acara per Batch & Penugasan Peserta

- **Tanggal:** 2026-12-08
- **Status:** draft — menunggu persetujuan
- **Konteks:** melengkapi fitur batch (WIP, belum di-commit) di `backend/src/batches` dan halaman batch desktop/mobile

## 1. Intent & alasan

Admin perlu mengelola susunan acara (rundown) untuk setiap batch. Batch yang satu seri biasanya memiliki rundown yang sama — misalnya `batch-01-A` dan `batch-01-B` — sehingga membuat batch baru sebaiknya bisa menyalin rundown yang sudah ada, bukan mengetik ulang. Batch lain (`batch-02`) boleh punya rundown berbeda.

Rundown yang sudah tersusun akan disajikan ke peserta sebagai tampilan read-only di HP masing-masing. Setiap peserta ditugaskan admin ke tepat satu batch, sehingga yang tampil adalah rundown batch-nya sendiri.

## 2. Goals

- CRUD rundown per batch dengan **jam absolut** (`HH:mm`), urut berdasarkan jam.
- Aksi **salin rundown** dari batch lain sebagai **snapshot** (bukan template hidup), tersedia saat membuat batch dan dari detail batch.
- Default sumber salin: batch dengan prefix kode yang sama (`batch-01-A` → `batch-01-B`).
- Admin menetapkan/memindahkan/melepas **tepat satu peserta per batch**.
- Peserta melihat rundown batch-nya sebagai **menu terpisah** (read-only, timeline, penanda kegiatan sekarang/berikutnya).
- Migration, entity, registrasi modul, dan test terfokus.

## 3. Non-goals

- Sinkronisasi hidup antar-batch: salinan tidak ikut berubah saat sumber diedit.
- Push real-time/WebSocket; data dimuat saat section dibuka dan lewat tombol refresh.
- Drag-and-drop reorder; urutan mengikuti jam.
- Halaman publik tanpa login.
- Akun anggota keluarga; peserta = user role `participant`.
- Perubahan model permission yang ada (tetap `profile.read` untuk baca, `users.write` untuk kelola).
- Redesain menu peserta yang lain.

## 4. Anti-goals

- Salinan yang tetap terhubung ke sumber (mengedit sumber mengubah salinan) — tidak diinginkan.
- Overbooking kuota secara diam-diam.
- Peserta bisa membaca rundown batch lain hanya dengan mengganti id di URL.
- Kehilangan data tanpa jejak: hapus batch menghapus rundown (cascade), tetapi penugasan peserta dikosongkan (`SET NULL`), bukan menghapus user.

## 5. Constraints

- Fitur batch saat ini masih **perubahan belum di-commit**; pekerjaan ini dibangun di atasnya. Commit WIP batch terlebih dahulu (commit terpisah) sebelum implementasi rundown.
- Backend ESM: import relatif berakhiran `.js`; test Vitest (`vi.fn()`).
- TypeORM MySQL, `synchronize: false`, migration dijalankan manual dan harus didaftarkan di `database.config.ts`.
- `ValidationPipe` global: `whitelist`, `forbidNonWhitelisted`, `transform` aktif.
- Permission guard: `superadmin` bypass; admin punya `users.read/write`; participant hanya `profile.read`.
- Jam batch disimpan `VARCHAR(10)`; jam rundown mengikuti pola `HH:mm`.
- UI memakai pola yang ada: drawer desktop, bottom sheet mobile, `HomeDashboardStateService`, token warna Tailwind.

## 6. Pendekatan yang dipertimbangkan

| Keputusan | Opsi | Trade-off | Dipilih |
|---|---|---|---|
| Penyimpanan rundown | A. Tabel anak `batch_rundowns` | + validasi/query/salin mudah; − migration & relasi | **A** |
| | B. Kolom JSON di `batches` | + cepat; − sulit validasi/urut/query, salin blob | B ditolak |
| UI kelola admin | A. Tab di detail batch (`Detail / Rundown / Peserta`) | + satu tempat, tanpa route baru; − konten tab padat | **A** |
| | B. Halaman admin terpisah per batch | + lega; − navigasi & duplikasi desktop/mobile | B ditolak |
| Tampilan peserta | A. Section `Rundown` baru di shell yang ada | + konsisten, state aplikasi tetap; − menambah item nav | **A** |
| | B. Halaman terpisah di luar shell | + bebas visual; − kehilangan navigasi/state | B ditolak |

## 7. Desain terpilih

### 7.1 Model data

**Tabel baru `batch_rundowns`**

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | INT PK AI | |
| `batch_id` | INT NOT NULL | FK → `batches.id`, `ON DELETE CASCADE`, index |
| `title` | VARCHAR(150) NOT NULL | wajib, di-trim |
| `description` | VARCHAR(500) NULL | opsional |
| `start_time` | VARCHAR(5) NOT NULL | `HH:mm` |
| `end_time` | VARCHAR(5) NOT NULL | `HH:mm`, `end >= start` divalidasi service |
| `pic` | VARCHAR(120) NULL | opsional |
| `location` | VARCHAR(120) NULL | opsional |
| `created_at` | DATETIME(3) | |
| `updated_at` | DATETIME(3) | |

Index: `idx_batch_rundowns_batch_start (batch_id, start_time)`. Tidak ada kolom `sort_order`; urutan selalu `start_time ASC, id ASC` (keputusan builder).

**Perubahan `users`**

- `batch_id INT NULL`, FK → `batches.id`, `ON DELETE SET NULL`, index `idx_users_batch`.
- Relasi 1 peserta → 1 batch dijaga oleh kolom tunggal ini (satu user hanya punya satu `batch_id`).
- Entity: tambah `ManyToOne(() => BatchEntity, { nullable: true, onDelete: 'SET NULL' })` dengan `@JoinColumn({ name: 'batch_id' })`; **tidak** di-eager-load agar query auth tidak berubah.

**Migration** `1733000003000-AddRundownAndBatchAssignment`:
1. `CREATE TABLE batch_rundowns ...`
2. `ALTER TABLE users ADD COLUMN batch_id INT NULL`, index, FK `ON DELETE SET NULL`.
3. `down`: drop FK + kolom, drop tabel.

Entity didaftarkan di `REGISTERED_ENTITIES`; migration di `REGISTERED_MIGRATIONS`.

### 7.2 API

Semua route di bawah prefix global `/api/v1`.

**Rundown (admin, `users.write` untuk semua operasi termasuk baca):**

| Method | Path | Body / hasil |
|---|---|---|
| GET | `/batches/:id/rundown` | `BatchRundownItem[]` urut jam |
| POST | `/batches/:id/rundown` | `{title,startTime,endTime,description?,pic?,location?}` → item |
| PATCH | `/batches/:id/rundown/:rundownId` | field opsional → item |
| DELETE | `/batches/:id/rundown/:rundownId` | `{deleted:true,id}` |
| POST | `/batches/:id/rundown/copy` | `{sourceBatchId}` → `BatchRundownItem[]` |

Aturan:
- Batch/item tidak ditemukan → 404.
- `endTime < startTime` → 400.
- Copy: `sourceBatchId === id` → 400; sumber kosong → 400; target yang sudah punya item **diganti seluruhnya** (UI meminta konfirmasi); dijalankan dalam transaksi (delete target + insert salinan).
- Salinan menyalin jam apa adanya (absolute), termasuk title/description/pic/location.
- PATCH: field yang **tidak dikirim** tidak berubah; `null` atau string kosong pada `description`/`pic`/`location` **mengosongkan** nilai. `title`, `startTime`, `endTime` tidak boleh null.

**Peserta batch (admin, `users.write`):**

| Method | Path | Body / hasil |
|---|---|---|
| GET | `/batches/:id/participants` | `{batchId, quota, count, participants:[{id,username,name}]}` |
| POST | `/batches/:id/participants` | `{userId}` → ringkasan peserta |
| DELETE | `/batches/:id/participants/:userId` | `{removed:true,id}` |

Aturan:
- Hanya user role `participant` dan `is_active = 1` yang bisa ditugaskan → 400/404.
- **Hitungan kuota hanya mencakup peserta aktif** (`role.name = 'participant' AND is_active = 1`). Penugasan lama milik user yang dinonaktifkan atau diubah role-nya tetap tersimpan, tetapi tidak dihitung dan tidak ditampilkan sebagai peserta aktif.
- Kuota bersifat **hard limit**: bila `count >= quota` → 409 "Kuota batch penuh".
- Menugaskan user yang **sudah ada di batch target** bersifat **idempotent** (sukses, tidak menambah hitungan, tidak kena 409).
- Menugaskan user yang sudah berada di batch lain **memindahkan** user tersebut (kolom tunggal); response menyertakan `previousBatchId` agar UI bisa memberi tahu.
- Menghapus peserta hanya melepas `batch_id` (tidak menghapus user); jika user bukan anggota batch itu → 404.

**Peserta melihat rundown (`profile.read`):**

| Method | Path | Hasil |
|---|---|---|
| GET | `/me/rundown` | `{batch: {id,code,name,visitDate,startTime,endTime,location} \| null, items: BatchRundownItem[]}` |

- Selalu memakai `batch_id` user yang login; **tidak menerima** parameter batch dari klien.
- User tanpa batch → `{batch:null, items:[]}` (bukan error).
- Ini satu-satunya jalur baca rundown untuk peserta, sehingga peserta tidak bisa mengakses batch lain lewat id.

**Daftar batch (perluasan yang sudah ada):**
- `GET /batches` menambah `rundownCount` per batch (`loadRelationCountAndMap`), agar form buat batch hanya menyarankan sumber salin yang benar-benar punya rundown.

**Daftar user (admin, `users.read`) — perluasan yang sudah ada:**
- `GET /users` menambah `batchId` dan `batchCode` pada setiap baris, untuk picker penugasan dan indikator batch saat ini. Tidak ada endpoint baru.

### 7.3 Struktur backend

```
backend/src/batches/
  entities/batch-rundown.entity.ts
  dto/create-rundown-item.dto.ts
  dto/update-rundown-item.dto.ts
  dto/copy-rundown.dto.ts
  dto/assign-participant.dto.ts
  rundown.service.ts
  batch-participants.service.ts
  rundown.controller.ts          // batches/:batchId/rundown...
  me-rundown.controller.ts       // me/rundown
```

- `BatchesModule` meng-import `TypeOrmModule.forFeature([BatchEntity, BatchRundownEntity, UserEntity])`.
- Validasi DTO mengikuti pola `create-batch.dto.ts` (`class-validator`, `Type`, `Matches`).
- `RundownService` menangani CRUD + copy + validasi waktu/urutan.
- `BatchParticipantsService` menangani assignment, kuota, dan pemindahan.
- `MeRundownController` memakai `@CurrentUser('id')` dan `profile.read`.
- Tidak perlu permission baru; mengikuti konvensi yang ada.

### 7.4 Frontend admin

**Service & model baru**
- `core/models/rundown.models.ts`: `RundownItem`, `CreateRundownRequest`, `UpdateRundownRequest`, `MeRundownResponse`.
- `core/services/rundown.service.ts`: signal `items`, `loading`, `saving`; `load(batchId)`, `create`, `update`, `remove`, `copy`.
- `core/services/batch-participants.service.ts`: signal `participants`, `count`, `quota`, `loading`; `load`, `assign`, `unassign`.
- `AuthService`/`UsersService` (baru, kecil) untuk daftar user: `core/services/users.service.ts` memuat `GET /users` dan menyaring role `participant`.

**Detail batch menjadi bertab**
- Tab state di `HomeDashboardStateService`: `batchDetailTab: 'detail' | 'rundown' | 'peserta'`, reset ke `'detail'` saat `openCreateBatch`/pilih batch/close.
- Tab bar dirender di drawer desktop dan bottom sheet mobile; konten tab:
  - **Detail** — konten batch yang sudah ada (jadwal, status, hapus).
  - **Rundown** — daftar item urut jam (jam, judul, PIC/lokasi, deskripsi), tombol tambah/edit/hapus, form inline (bukan sheet bersarang), kontrol "Salin rundown dari" (select batch + tombol; konfirmasi jika target tidak kosong), empty state.
  - **Peserta** — `count/quota`, pencarian, daftar peserta + tombol lepas, picker "Tambah peserta" dari user participant (menampilkan batch saat ini bila sudah ditugaskan), peringatan kuota penuh.
- Saat `selectedBatch` berubah/terbuka → muat rundown dan peserta batch tersebut.

**Form buat batch**
- Tambah select opsional **"Salin rundown dari batch"** berisi batch yang sudah ada.
- Default otomatis: sibling dengan base prefix sama (`batch-01-A` → `batch-01-B`), dihitung oleh helper murni `suggestRundownSource(code, batches)`.
- Setelah batch berhasil dibuat, bila sumber dipilih → panggil copy. Jika copy gagal, batch tetap ada dan error ditampilkan di detail batch (bukan rollback).

### 7.5 Tampilan peserta

- Item nav baru `rundown` (label "Rundown", short label "Rundown", icon `calendar`) hanya untuk user **tanpa** `users.write` (peserta). Admin mengelola dari detail batch.
- Satu komponen display dipakai desktop & mobile: `home/shared/rundown-display/rundown-display.component.ts`.
- Section `rundown` ditambahkan ke kedua shell (`home-desktop`, `home-mobile`).
- Saat section dibuka → `MeRundownService.load()`; tombol refresh manual.
- UI:
  - Kartu ringkas batch: kode, nama, tanggal, jam, lokasi.
  - Timeline item: jam, judul, deskripsi, PIC/lokasi.
  - Status berbasis tanggal kunjungan + jam sekarang, dihitung pada zona **Asia/Jakarta (WIB)**: `past` (redup), `current` (highlight + "Sedang berlangsung"), `next` (badge "Berikutnya"), `upcoming`.
  - Jika `visitDate` bukan hari ini, tidak ada status `current`/`next`: batch lampau menampilkan label "Selesai", batch mendatang "Akan datang", dan semua item netral.
  - Empty state: belum ditugaskan ("Hubungi admin") vs batch tanpa item ("Rundown belum tersedia").
- Helper murni `getRundownStatus(item, visitDate, now)` (zona WIB) + penentuan `next` diuji unit, termasuk kasus bukan hari kunjungan dan pergantian tengah malam.

### 7.6 Error & state

- Error API ditampilkan inline di tab/section terkait (pola `batchError` yang ada).
- 409 kuota penuh → pesan jelas di tab Peserta.
- 401 ditangani interceptor yang ada; 403 tidak diekspos ke peserta karena route terpisah.
- Loading memakai teks/placeholder seperti pola batch saat ini.

### 7.7 Rencana test

**Backend (Vitest, fokus service):**
- Rundown: create menolak `end < start`; list terurut; update mengosongkan field opsional via `null`; delete; copy mengganti target dan menyalin jam apa adanya; copy ke diri sendiri ditolak; sumber kosong ditolak; batch tidak ditemukan 404.
- Participants: hanya role participant aktif; kuota penuh 409 dan hitungan hanya peserta aktif; assign user yang sudah di batch target idempotent; assign memindahkan user dari batch lama dan mengembalikan `previousBatchId`; unassign melepas; unassign user yang bukan anggota 404.
- `/me/rundown`: memakai `batch_id` user; tanpa batch → `{batch:null,items:[]}`; tidak menerima override batch.

**Frontend:**
- `suggestRundownSource` (prefix matching, tanpa kandidat, kode tanpa `-`, hanya kandidat dengan `rundownCount > 0`).
- `getRundownStatus` (past/current/next/upcoming; bukan hari kunjungan; zona WIB; batas jam).
- Service memanggil path yang benar dan meng-update signal (opsional, ringan).

**Manual:**
- Buat `batch-01-A` + rundown → buat `batch-01-B` dengan salin default → item identik → edit B tidak mengubah A.
- Assign peserta ke B → login peserta → menu Rundown menampilkan B; peserta tanpa batch melihat empty state.
- Tambah peserta melebihi kuota → ditolak.

### 7.8 Urutan implementasi

0. Commit WIP batch yang sekarang (commit terpisah) agar baseline bersih.
1. Migration + entity + registrasi (`database.config.ts`).
2. Backend rundown (DTO, service, controller) + test.
3. Backend participants + perluasan `GET /users` + test.
4. Backend `/me/rundown` + test.
5. Frontend model/service + helper + test.
6. Admin: tab detail batch (rundown & peserta) + salin saat buat batch.
7. Peserta: nav item + display component.
8. Verifikasi: `npm test`, `npm run build`, `npm run lint` (backend & frontend), jalankan migration di DB dev, uji manual alur di atas.

### 7.9 Keputusan builder (boleh dikoreksi saat review)

- Tanpa kolom `sort_order`; urutan dari jam.
- Copy **mengganti** isi target (dengan konfirmasi UI), bukan append.
- Status timeline memakai zona **Asia/Jakarta (WIB)**; `current`/`next` hanya pada hari kunjungan; di luar itu netral ("Selesai"/"Akan datang").
- Kuota = hard limit, dihitung dari peserta aktif saja; assign ulang ke batch yang sama idempotent.
- PATCH `null`/string kosong mengosongkan `description`/`pic`/`location`.
- Pemindahan peserta antar-batch langsung diizinkan (dengan info batch lama).
- Form rundown inline di tab, bukan sheet bersarang.
- Tanpa auto-refresh/polling pada display peserta.
- Admin tidak punya pratinjau display peserta (hanya editor).
- Tab detail disimpan di state service, bukan route.
- Nama permission tetap `profile.read` / `users.write` (tidak menambah permission baru).

## 8. Yang diserahkan ke builder

- Penamaan persis DTO/field response dan bentuk pesan error.
- Komposisi visual timeline peserta (dalam batasan token & pola yang ada).
- Apakah picker peserta memuat semua user sekaligus atau mencari server-side (default: muat semua, filter di klien; jumlah user kecil).
- Detail animasi/transisi tab dan empty state.
