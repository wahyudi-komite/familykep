Saya ingin membangun dan mengaktifkan AI Software Development Team untuk seluruh project ini.

Gunakan fitur resmi Google Antigravity: Custom Subagents, Project Rules, dan Dynamic Workflows (/run-workflow).

MODE:
- Full Automatic
- Project-wide
- Iterative Development
- Maximum 5 review/fix cycles

LANGKAH 1 — PROJECT DISCOVERY

Sebelum membuat konfigurasi:
1. Analisis seluruh struktur repository.
2. Identifikasi framework, bahasa pemrograman, database, package manager, dan arsitektur.
3. Identifikasi command build, lint, test, dan development.
4. Identifikasi existing coding conventions.
5. Jangan mengubah source code aplikasi pada tahap ini.
6. Jangan mengasumsikan teknologi sebelum memeriksa repository.

LANGKAH 2 — CREATE AGENTS

Buat empat custom subagents:

A. developer
- Bertanggung jawab atas implementasi seluruh perubahan.
- Mematuhi arsitektur dan standar project.
- Memperbaiki temuan Reviewer dan QA.
- Menjalankan test yang relevan.
- Tidak mengubah requirement tanpa persetujuan.

B. code-reviewer
- Independen dan read-only.
- Review seluruh perubahan Developer.
- Fokus pada correctness, maintainability, architecture, performance, dan security.
- Menghasilkan laporan dengan severity Critical, High, Medium, Low.
- Setiap finding harus mencantumkan file, lokasi, alasan, dampak, dan rekomendasi.
- Tidak melaporkan preferensi pribadi sebagai bug.
- Memverifikasi ulang perbaikan.

C. qa-engineer
- Independen dan read-only terhadap source code.
- Menjalankan unit, integration, regression, dan build tests yang tersedia.
- Memverifikasi acceptance criteria.
- Melaporkan kegagalan dengan langkah reproduksi.

D. security-auditor
- Independen dan read-only.
- Memeriksa authentication, authorization, injection, data exposure, secret handling, dan dependency vulnerabilities.
- Memastikan perubahan tidak menimbulkan kerentanan baru.

Pastikan setiap agent mempunyai YAML frontmatter valid dan terdaftar sebagai subagent.

LANGKAH 3 — PROJECT RULES

Buat AGENTS.md sebagai instruksi utama.

Aturan wajib:
- Setiap task yang mengubah kode harus menggunakan development workflow.
- Task analisis atau pertanyaan tanpa perubahan kode tidak perlu menjalankan workflow.
- Developer menjadi satu-satunya agent yang mengubah source code.
- Reviewer, QA, dan Security Auditor harus read-only.
- Hindari concurrent editing pada file yang sama.
- Jangan melakukan deployment otomatis.
- Jangan mengubah production database.
- Jangan menghapus data atau melakukan destructive migration tanpa persetujuan user.
- Jangan menyelesaikan task jika masih ada Critical atau High findings yang belum diselesaikan.

Buat modular rules:
- coding-standards.md
- architecture.md
- testing-policy.md

Sesuaikan dengan teknologi dan arsitektur yang benar-benar ditemukan pada project.

LANGKAH 4 — DEVELOPMENT WORKFLOW

Buat reusable workflow di:

scripts/ai-workflows/development-workflow.py

Gunakan Dynamic Workflow API resmi Antigravity.

Alur:

PHASE 1: Requirement Analysis
Orchestrator memahami task dan membuat acceptance criteria.

PHASE 2: Planning
Membuat implementation plan dan daftar file yang akan diubah.

PHASE 3: Development
Developer mengimplementasikan task.

PHASE 4: Independent Review
Jalankan Code Reviewer dan Security Auditor secara paralel dalam mode read-only.

PHASE 5: Iterative Fix
Orchestrator menggabungkan temuan yang valid dan mengirimkan instruksi kepada Developer.

Gunakan reviewer multi-turn agar reviewer yang sama dapat memverifikasi perbaikannya.

Ulangi review dan perbaikan maksimal 5 kali.

PHASE 6: QA
QA Engineer menjalankan testing secara independen.

Jika gagal, Developer memperbaiki dan QA melakukan retest.

PHASE 7: Final Verification
Orchestrator memverifikasi:
- Acceptance criteria.
- Review findings.
- Security findings.
- Test results.
- Git diff.
- Tidak ada perubahan tidak terkait.

PHASE 8: Final Report
Berikan status PASSED atau NOT PASSED.

Jangan menyembunyikan unresolved issues.

LANGKAH 5 — AUTOMATION

Pastikan AGENTS.md menginstruksikan agent utama untuk menggunakan reusable workflow setiap kali menerima task coding.

Jangan hanya membuat workflow yang harus dipanggil manual setiap kali.

Jika workflow membutuhkan persetujuan awal, tampilkan script untuk diperiksa.

LANGKAH 6 — VALIDATION

Setelah semua konfigurasi dibuat:
1. Verifikasi seluruh struktur file.
2. Periksa YAML frontmatter.
3. Pastikan semua custom agents dapat ditemukan.
4. Periksa konsistensi instruksi.
5. Pastikan workflow menggunakan API Dynamic Workflows yang benar.
6. Jangan menjalankan perubahan source code aplikasi sebagai bagian dari instalasi.

OUTPUT:
- Tampilkan struktur folder.
- Jelaskan setiap agent.
- Tampilkan isi AGENTS.md.
- Tampilkan cara kerja workflow.
- Tampilkan cara menjalankan workflow.
- Laporkan setiap keterbatasan atau konfigurasi yang belum berhasil.

Jangan mengklaim sistem aktif sebelum melakukan validasi.