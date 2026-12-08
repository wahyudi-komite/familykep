# Audit UI/UX — Family Visit Portal (Frontend)

- **Tanggal:** 2026-12-08
- **Cakupan:** UI/UX frontend Angular (`frontend/`)
- **Revisi yang diaudit:** `b33c436` (`feat(frontend): apply Daihatsu Family Visit theme and redesign login`) + perubahan working tree saat audit
- **Mode:** laporan saja — tidak ada kode aplikasi yang diubah
- **Status:** temuan terbuka (belum dikerjakan)

## Metode

Seluruh komponen frontend dibaca: shell & routing, login, change-password, home desktop & mobile, shared component (bottom-sheet, horizontal-chips, mobile-card-list, mobile-fab, slide-over-drawer, app-icon, brand-mark), state service, auth service/guard/interceptor, `styles.css`, `index.html`, serta konfigurasi build. Data role/permission peserta ikut diverifikasi ke database.

---

## Ringkasan

Identitas visual kuat dan konsisten (palet Daihatsu, Plus Jakarta Sans + JetBrains Mono, kartu "voxel", animasi spring). Struktur desktop/mobile dipisah dengan rapi.

Masalah utamanya bukan estetika, melainkan **kesesuaian dengan pengguna akhir**: aplikasi masih terasa seperti *dashboard demo RBAC/developer*, bukan portal kunjungan keluarga. Peserta (`participant`) hanya punya izin `profile.read`, sehingga yang dilihat adalah matriks izin internal, endpoint API, dan penjelasan JWT/cookie — bukan jadwal kunjungan, undangan, atau check-in.

Isu teknis UX yang nyata: navigasi tidak masuk URL (back button keluar app), modal tanpa focus trap/scroll lock, aksi desktop hanya muncul saat hover, layout desktop dipakai di tablet sempit, dan form batch "diam" saat invalid.

### Skor ringkas

| Aspek | Nilai |
|---|---|
| Identitas visual & konsistensi | 8/10 |
| UX mobile (gesture, navigasi, keyboard) | 5/10 |
| Aksesibilitas (WCAG AA) | 5/10 |
| Kesesuaian konten dengan pengguna akhir | 3/10 |
| Ketahanan/responsif lintas ukuran | 5/10 |

---

## Yang sudah baik

- **Sistem visual konsisten** — border, radius, spacing, dan tipografi seragam; `font-mono-tabular` untuk data angka/kode.
- **Target sentuh mobile** dijaga 44–48px (`min-h-[44px]`, `min-h-[48px]`).
- **Label & alt dasar** sudah ada: label form login/change-password, `alt` banner, `aria-label` pada sebagian besar tombol ikon, `role="alert"` pada error login/change-password.
- **Safe area** iOS dipakai (`env(safe-area-inset-bottom)`) di dock, FAB, sheet, dan login.
- **Login** punya show/hide password, autocomplete, dan penanganan `returnUrl`.
- **Build & test hijau** (verifikasi sebelumnya): frontend build OK, 2 test lulus.

---

## P0 — Perlu segera diperbaiki

| # | Temuan | Bukti | Dampak |
|---|---|---|---|
| 1 | **Navigasi section tidak ada di URL** — semua section (`beranda/batch/akses/keamanan/akun`) hanya signal, tanpa route/query param. | `home-dashboard-state.service.ts:64`, `:218`; tidak ada `popstate`/`history` | Back button Android menutup app, bukan kembali ke Beranda. Refresh reset ke Beranda. Tidak bisa deep-link/share. |
| 2 | **Konten tidak sesuai audiens peserta** — halaman Akses menampilkan kode permission + endpoint (`/api/v1/profile`); halaman Keamanan berisi copy teknis JWT/cookie/throttle. Peserta hanya punya `profile.read`. | `state.service.ts:128-153`, `:191-216`; data DB: participant = `profile.read` | Pengguna keluarga disuguhi istilah internal yang tidak berguna; alur inti "family visit" tidak ada. |
| 3 | **Modal/drawer tanpa focus trap, scroll lock, dan focus restore** — hanya `aria-modal="true"` dan Escape. | `bottom-sheet.component.ts:10-25`, `slide-over-drawer.component.ts:55-67`; `cdkTrapFocus`/`FocusTrap` tidak dipakai | Fokus keyboard bisa keluar ke belakang modal; konten utama tetap bisa di-scroll di belakang sheet; pembaca layar dibohongi oleh `aria-modal`. |
| 4 | **Aksi utama tabel desktop hanya muncul saat hover** (`opacity-0 group-hover:opacity-100`); baris `<tr>` tidak fokusable. | `home-desktop.component.html:432-439`, `:544-551` (baris `:399-402`) | Pengguna keyboard tidak bisa membuka detail; di perangkat sentuh lebar aksi tak terlihat. |
| 5 | **Tablet 768–1023px memakai shell desktop** — sidebar 244px + tabel 5–6 kolom; wrapper tabel `overflow-hidden`, bukan `overflow-x-auto`. | `viewport.service.ts:3` (batas 767.98px); `home-desktop.component.html:378`, `:500` | Di iPad potret/mini laptop konten terjepit dan kolom tabel berpotensi terpotong tanpa scroll horizontal. |
| 6 | **Hapus batch tanpa konfirmasi** — tombol destruktif langsung mengeksekusi delete dari dalam sheet. | `home-desktop.component.html:797-804`, `home-mobile.component.html:525-532` | Salah tap = data batch hilang permanen. |
| 7 | **Form batch tidak menampilkan error field** — `novalidate`, submit invalid hanya `markAllAsTouched()`, template tanpa pesan error. | `batch-form.component.ts:211-215` (template `:12-188`) | Klik "Simpan Batch" dengan field kosong terasa seperti tombol rusak. |
| 8 | **Loop "Kembali" pada alur wajib ganti password** — tombol kembali mengarah ke `/`, lalu guard mengembalikan ke `/change-password`. | `change-password.component.html:4-10`, `:19-25`; `auth.guard.ts:53-59` | Tombol tampak bisa ditekan tapi "tidak melakukan apa-apa" untuk user `cpasswd=0`. |

---

## P1 — Penting, tapi tidak memblokir

9. **Kartu status mencampur dua makna.** Di mobile, teks "Perlu Ganti Password" dipasangkan dengan badge `AKTIF/NONAKTIF` (itu `isActive`, bukan status password). — `home-mobile.component.html:114-133`.
10. **Kontras teks merah di atas tint merah 10% di bawah AA.** Estimasi `#D91E2A` di atas `#D91E2A/10` ≈ **4.3:1** (< 4.5:1 untuk teks normal), dipakai pada badge 10–12px dan pesan error. — `home-desktop.component.html:268-277`, `:372-376`; `home-mobile.component.html:123-132`.
11. **Tanggal berbahasa Inggris.** Tidak ada `LOCALE_ID`/`registerLocaleData`, padahal `DatePipe` dipakai dengan pola `dd MMM yyyy`. — `app.config.ts:14-20`, `home-desktop.component.html:239-243`.
12. **Login salah memetakan error.** Semua non-401 (termasuk 429 rate-limit dan 5xx) jadi "Tidak dapat terhubung ke server". — `login.component.ts:57-62`.
13. **Validator konfirmasi password bisa basi.** `confirmPassword` membaca `newPassword` di parent, tetapi perubahan `newPassword` tidak memicu revalidasi konfirmasi. — `change-password.component.ts:15-25`, `:43-47`.
14. **Error async tidak diumumkan & input pencarian tanpa label.** Error batch berupa `<p>` tanpa `role="alert"`/`aria-live` (`aria-live` tidak dipakai di seluruh app); search hanya mengandalkan placeholder. — `home-mobile.component.html:174-180`, `:189-193`; `home-desktop.component.html:352-358`, `:489-495`.
15. **Tidak menghormati `prefers-reduced-motion`.** Animasi spring sheet/drawer/backdrop selalu jalan. — `styles.css:95-138`.
16. **Metadata mobile & aset kurang.** Tidak ada `theme-color`, `manifest`, `apple-touch-icon`; banner 345 KB (JPG) tanpa `loading="lazy"`/format modern. — `index.html:1-18`; `public/images/family-visit-banner.jpg`.
17. **Drag handle tanpa drag.** Sheet menampilkan handle visual, tapi tidak ada swipe-to-dismiss; juga tidak ada animasi exit (hanya animasi masuk). — `bottom-sheet.component.html:15-17`; `styles.css:126-134`.

---

## P2 — Perbaikan bertahap

18. **Design token tidak dipakai.** `--color-canvas/ink/muted/accent` didefinisikan tetapi **0 pemakaian**; sebaliknya ada **±370 literal** `#D91E2A/#14171A/#F7F8F5/#5C636A` di HTML/TS. — `styles.css:3-15`. Paling berisiko membuat UI melenceng saat tema berubah.
19. **Duplikasi desktop vs mobile.** Dua implementasi penuh (807 & 535 baris) untuk konten yang sama → rawan divergensi; sudah terlihat pada security card dan status kredensial. — `home-desktop.component.html`, `home-mobile.component.html`.
20. **"Sinkronkan Sesi" tanpa feedback** — tidak ada loading/disabled/sukses, bisa di-spam. — `home-desktop.component.html:125-132`.
21. **Form batch:** "Catatan" memakai input 1 baris (bukan textarea); tidak ada validasi `start < end` atau larangan tanggal lampau di klien. — `batch-form.component.ts:202-208`.
22. **Campur bahasa ID/EN** pada UI yang ditujukan ke keluarga: Open/Draft/Closed, Permission, Endpoint, Telemetry, Batch. — tersebar di seluruh home.
23. **Gating role memakai izin yang salah semantik:** "Kelola Batch" digerbangi `users.write`, bukan izin batch. — `state.service.ts:40-42`.
24. **Perlindungan regresi desain minim:** hanya 1 file spec (`app.spec.ts`) untuk seluruh UI.

---

## Rekomendasi prioritas

### Quick wins (½–1 hari)

- Tambah `overflow-x-auto` + `min-w-[720px]` pada wrapper tabel desktop.
- Ganti aksi hover-only: `group-focus-within:opacity-100` + jadikan baris/aksi fokusable, atau tampilkan tombol "Kelola" permanen.
- Konfirmasi hapus batch (dialog/`confirm`) dan tampilkan pesan error field di form batch.
- Naikkan breakpoint desktop ke `lg` (≥1024px) atau auto-collapse sidebar di 768–1023.
- Tambah `role="alert"` pada error batch; `aria-label` pada input search.
- Daftarkan `LOCALE_ID: 'id-ID'` + `registerLocaleData`.
- Perbaiki pemetaan error login (401 / 423 / 429 / 5xx).
- Perbaiki label kartu kredensial agar tidak mencampur `cpasswd` dan `isActive`.

### Sprint berikutnya

- **Navigasi berbasis route** (`/batch`, `/akses`, …) supaya back/refresh/deep-link benar.
- **Modal a11y**: `cdkTrapFocus`, scroll lock, focus restore, `aria-labelledby`.
- **Audit kontras** dan ganti badge merah ke kombinasi `#B3121D`-on-tint atau teks `#14171A` dengan dot merah.
- **Reduced-motion** + exit animation + swipe-to-dismiss (jika handle dipertahankan).
- **Ubah konten peserta**: ganti "Matriks Akses/Keamanan/Endpoint" dengan alur family visit (jadwal, undangan, daftar anggota keluarga, check-in). Sembunyikan halaman teknis di balik role admin.

### Fondasi

- Pakai token warna (hapus 370 literal); tambah `focus-visible` yang konsisten.
- Satukan komponen section agar desktop & mobile berbagi konten (responsive composition, bukan dua implementasi).
- Tambah test komponen untuk alur kritis (login, forced change-password, buat/hapus batch, sheet).

---

## Checklist tindak lanjut

- [ ] P0-1 Navigasi section masuk URL (route/query param)
- [ ] P0-2 Konten sesuai audiens peserta (alur family visit)
- [ ] P0-3 Focus trap + scroll lock + focus restore untuk modal/drawer
- [ ] P0-4 Aksi tabel desktop tidak hover-only
- [ ] P0-5 Responsif tablet 768–1023px
- [ ] P0-6 Konfirmasi hapus batch
- [ ] P0-7 Pesan validasi field form batch
- [ ] P0-8 Hilangkan loop "Kembali" pada forced password change
- [ ] P1-9 Pisahkan status kredensial vs status akun
- [ ] P1-10 Perbaiki kontras badge/error merah
- [ ] P1-11 Registrasi locale `id-ID`
- [ ] P1-12 Pemetaan error login 429/5xx
- [ ] P1-13 Revalidasi konfirmasi password
- [ ] P1-14 `aria-live` untuk error async + label search
- [ ] P1-15 Dukungan `prefers-reduced-motion`
- [ ] P1-16 `theme-color`, manifest, optimasi banner
- [ ] P1-17 Konsistensi affordance sheet (drag/exit animation)
- [ ] P2-18 Migrasi ke design token
- [ ] P2-19 Kurangi duplikasi desktop/mobile
- [ ] P2-20 Feedback "Sinkronkan Sesi"
- [ ] P2-21 Perbaiki form batch (textarea, validasi waktu)
- [ ] P2-22 Konsistensi bahasa ID/EN
- [ ] P2-23 Izin yang tepat untuk gating batch
- [ ] P2-24 Tambah test komponen UI
