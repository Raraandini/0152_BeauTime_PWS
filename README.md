# BeauTime — API Reservasi & Antrean Salon

**Rara Andini Batrisyia · 20240140152**  
Proyek Akhir Individu Pengembangan Web Service (PWS) · Semester 5

Backend REST API untuk sistem reservasi perawatan salon, pencarian jadwal tersedia, dan pemantauan nomor antrean secara *real-time*. Dibangun menggunakan **Node.js, Express.js, PostgreSQL (Supabase), dan Sequelize ORM**, lengkap dengan autentikasi JWT (access & refresh token), hak akses berbasis peran, dokumentasi Swagger UI, antarmuka web admin/pelanggan, serta chatbot **Tanya Bea**.

> Versi PWS ini mengadaptasi alur reservasi dan enam katalog layanan dari [BeauTime PAM](https://github.com/Raraandini/0152_API_BeauTime).

## Tautan Proyek

* **Repository GitHub:** https://github.com/Raraandini/0152_BeauTime_PWS
* **Riwayat Commit GitHub:** https://github.com/Raraandini/0152_BeauTime_PWS/commits/main/
* **Live API & Web (Vercel):** https://0152-beau-time-pws.vercel.app
* **Swagger UI (Online):** https://0152-beau-time-pws.vercel.app/api-docs
* **OpenAPI JSON (Online):** https://0152-beau-time-pws.vercel.app/openapi.json
* **Health Check:** https://0152-beau-time-pws.vercel.app/api/health
* **ERD (Google Docs):** https://docs.google.com/document/d/1a6vEX8OvMb2X6LyAb8O68og5YpI5vkw_izF4nzFctLM/edit?usp=sharing
* **Use Case Diagram (Google Docs):** https://docs.google.com/document/d/1DPgD3vj-7qfIoN78i_YLVRDMYpWarsf6wS_zp4mjKQo/edit?usp=sharing

---

## Fitur & Hak Akses (CRUDS)

Lima modul utama mendukung operasi **Create, Read, Update, Delete, dan Search (CRUDS)** sesuai hak akses peran (`admin` dan `pelanggan`).

| Modul | Admin | Pelanggan | Parameter Pencarian / Filter |
| --- | --- | --- | --- |
| **Pelanggan** | Kelola akun pelanggan | Lihat & ubah profil sendiri (`/auth/me`) | `keyword` (nama, email, no. HP) |
| **Kategori** | Kelola kategori perawatan | Lihat daftar & detail kategori | `keyword` (nama kategori) |
| **Layanan** | Kelola perawatan, harga, durasi | Pilih layanan & lihat detail | `keyword`, `id_kategori` |
| **Jadwal** | Atur jam operasional & slot | Lihat jadwal mendatang | `tanggal` (`YYYY-MM-DD`), `tersedia_saja` |
| **Booking** | Lihat semua antrean & ubah status | Buat, lihat, batalkan reservasi sendiri | `keyword` (no. antrean, nama, layanan, status) |

* **Aturan Reservasi:** Nomor antrean otomatis berformat `BT-YYYYMMDD-NNN` (zona waktu WIB). Satu slot hanya berlaku untuk satu reservasi aktif dan durasinya harus mencukupi durasi layanan. Pembatalan oleh pelanggan hanya dapat dilakukan saat status `Menunggu` sebelum jam mulai, dan slot otomatis terbuka kembali.

```mermaid
flowchart TD
    A["Menunggu"] -->|"Admin memulai layanan"| B["Diproses"]
    B -->|"Admin menuntaskan layanan"| C["Selesai"]
    A -->|"Pelanggan membatalkan sebelum jam mulai"| D["Dibatalkan"]
    D --> E["Slot tersedia kembali"]
```

### Katalog Awal (Seeder)

| Kategori | Layanan | Durasi | Harga |
| --- | --- | ---: | ---: |
| Hair Care | Haircut | 30 menit | Rp50.000 |
| Hair Care | Creambath | 45 menit | Rp65.000 |
| Hair Care | Hair Spa | 60 menit | Rp85.000 |
| Hair Care | Hair Coloring | 120 menit | Rp200.000 |
| Facial Care | Facial Treatment | 60 menit | Rp100.000 |
| Nail Care | Nail Art | 60 menit | Rp75.000 |

---

## Menjalankan di Lokal

Pastikan **Git, Node.js (v20/v24+), dan PostgreSQL** sudah terpasang.

1. **Clone repository dan instal dependensi**
   ```powershell
   git clone [https://github.com/Raraandini/0152_BeauTime_PWS.git](https://github.com/Raraandini/0152_BeauTime_PWS.git)
   Set-Location .\0152_BeauTime_PWS
   npm ci
   ```
2. **Siapkan file `.env`**  
   Jalankan `node scripts/setup-env.js` (atau salin `.env.example` menjadi `.env`), buat database `beautime_pws` di PostgreSQL/pgAdmin, lalu lengkapi konfigurasi berikut:

   | Variabel | Keterangan |
   | --- | --- |
   | `NODE_ENV`, `PORT` | `development` dan `3002` |
   | `DB_HOST`, `DB_PORT`, `DB_DIALECT` | `localhost`, `5432`, `postgres` |
   | `DB_DATABASE`, `DB_USER`, `DB_PASS` | `beautime_pws` dan kredensial PostgreSQL lokal |
   | `POSTGRES_URL` | Kosongkan untuk lokal (isi saat menggunakan Supabase/production) |
   | `JWT_SECRET`, `JWT_REFRESH_SECRET` | Dua kunci acak berbeda untuk access token & refresh token |
   | `JWT_EXPIRES`, `JWT_REFRESH_EXPIRES` | Contoh: `15m` dan `7d` |
   | `ADMIN_NAMA`, `ADMIN_EMAIL`, `ADMIN_NO_HP`, `ADMIN_PASSWORD` | Kredensial akun admin awal (password min. 12 karakter, HP 10–15 digit) |

   > *Jangan menyertakan `.env`, kata sandi, kunci JWT, atau URL privat database ke dalam commit Git.*

3. **Jalankan migrasi dan seeder** *(lewati jika tabel & data awal sudah ada)*
   ```powershell
   npx sequelize-cli db:migrate --env development
   npx sequelize-cli db:seed --seed 20261229000100-admin.js --env development
   npx sequelize-cli db:seed --seed 20261229000200-katalog-jadwal-pam.js --env development
   ```
   Seeder menyiapkan 1 akun admin, 3 kategori, 6 layanan, dan 21 slot jadwal untuk 7 hari ke depan (09.00–11.00, 11.00–12.30, 17.00–19.00 WIB).

4. **Jalankan server**
   ```powershell
   node index.js
   ```
   * Website: `http://localhost:3002/`
   * Health Check: `http://localhost:3002/api/health` (`200`, `data.database: "connected"`)
   * Swagger UI: `http://localhost:3002/api-docs`
   * OpenAPI JSON: `http://localhost:3002/openapi.json`

---

## Ringkasan Endpoint API

Base URL: `https://0152-beau-time-pws.vercel.app/api` (atau `http://localhost:3002/api` di lokal). Total terdapat **33 operasi** yang terdokumentasi di OpenAPI.

### Autentikasi & Profil
| Metode | Rute | Fungsi |
| --- | --- | --- |
| `GET` | `/health` | Cek status server dan koneksi database |
| `POST` | `/auth/register` | Registrasi akun pelanggan baru |
| `POST` | `/auth/login` | Login untuk mendapatkan `access_token` dan `refresh_token` |
| `POST` | `/auth/refresh` | Memperbarui pasangan token dengan `refresh_token` aktif |
| `POST` | `/auth/logout` | Mencabut sesi dengan `refresh_token` terbaru |
| `GET`, `PUT` | `/auth/me` | Melihat atau memperbarui profil sendiri |
| `PUT` | `/auth/password` | Mengubah kata sandi akun |

### Modul CRUDS
Setiap modul menyediakan `GET` & `POST` pada rute daftar, serta `GET`, `PUT`, & `DELETE` pada rute detail (`/{id}`).

| Daftar | Detail | Contoh Pencarian |
| --- | --- | --- |
| `/pelanggan` | `/pelanggan/{id}` | `GET /pelanggan?keyword=Rara` |
| `/kategori` | `/kategori/{id}` | `GET /kategori?keyword=Hair` |
| `/layanan` | `/layanan/{id}` | `GET /layanan?keyword=Spa&id_kategori=1` |
| `/jadwal` | `/jadwal/{id}` | `GET /jadwal?tanggal=2026-12-31&tersedia_saja=true` |
| `/booking` | `/booking/{id}` | `GET /booking?keyword=Menunggu` |

---

## Penggunaan Swagger UI & Chatbot Tanya Bea

### 1. Pengujian melalui Swagger UI
Buka `https://0152-beau-time-pws.vercel.app/api-docs` (atau `http://localhost:3002/api-docs`):

1. Buka `POST /auth/register`, klik **Try it out**, isi data pelanggan uji, lalu klik **Execute** *(lewati jika akun sudah terdaftar)*.
2. Buka `POST /auth/login` dengan email dan password yang sama, lalu salin nilai `data.access_token`.
3. Klik tombol **Authorize** di kanan atas, tempel token **tanpa awalan `Bearer`**, klik **Authorize**, lalu **Close**.
4. Cek profil di `GET /auth/me`, lalu ambil `id_layanan` dari `GET /layanan` dan `id_jadwal` yang durasinya mencukupi dari `GET /jadwal?tersedia_saja=true`.
5. Buat reservasi melalui `POST /booking` dengan body JSON:
   ```json
   {
     "id_layanan": 1,
     "id_jadwal": 2
   }
   ```
   Pastikan respons mengembalikan HTTP `201` dengan `nomor_antrean` dan status `Menunggu`.
6. Uji pembatalan pelanggan dengan `DELETE /booking/{id}` sebelum jam mulai (slot terbuka kembali), atau login sebagai **admin** dan perbarui token di **Authorize** untuk mengubah status reservasi melalui `PUT /booking/{id}` (`Diproses` → `Selesai`).
7. Uji pembaruan sesi melalui `POST /auth/refresh` dan keluar melalui `POST /auth/logout` dengan mengirim `refresh_token` pada body JSON.

### 2. Penggunaan Chatbot Tanya Bea
1. Buka antarmuka web di `https://0152-beau-time-pws.vercel.app/` (atau `http://localhost:3002/` di lokal) lalu **Login** sebagai pelanggan atau admin.
2. Klik tombol **+ Tanya Bea** di pojok kanan bawah halaman.
3. Ketik pertanyaan sesuai peran akun — Bea membaca data langsung dari API:
   * **Pelanggan:** ketik *"Harga"*, *"Jadwal besok"*, atau *"Status booking"* untuk melihat daftar perawatan, slot tersedia, dan antrean pribadi.
   * **Admin:** ketik *"Booking"* untuk melihat ringkasan jumlah reservasi per status (`Menunggu`, `Diproses`, `Selesai`, `Dibatalkan`).

---

## Deployment Vercel & Supabase

* **Database Cloud:** PostgreSQL di **Supabase** dengan seluruh 5 tabel termigrasi via Sequelize (`SequelizeMeta` tercatat aktif).
* **Environment Variables di Vercel:** `POSTGRES_URL` (dengan konfigurasi SSL Supabase), `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES`, `JWT_REFRESH_EXPIRES`, dan `NODE_ENV=production` terpasang di environment **Production**.
* **Konfigurasi Server:** `index.js` mengekspor instance Express (`module.exports = app`) untuk Vercel serverless function sekaligus menyediakan listener lokal.
* **Swagger Online:** Dapat diakses di `/api-docs` dan `/openapi.json` dengan server relatif `/api` serta aset Swagger UI via CDN.

---

## Pengujian Otomatis & Validasi

Jalankan *smoke test* OpenAPI dan rute Express dari folder utama:

```powershell
node --test tests/swagger.test.js
```

| Skenario Uji | Status HTTP |
| --- | :---: |
| Akses `GET /auth/me` tanpa token | `401` |
| Pelanggan mengakses daftar seluruh pelanggan (`GET /pelanggan`) | `403` |
| Memesan layanan 120 menit pada slot 90 menit | `400` |
| Memesan slot jadwal yang sudah terisi | `409` |
| Pelanggan mengakses detail reservasi milik akun lain | `404` |
| Pembatalan reservasi sendiri sebelum jam mulai | `200` (status `Dibatalkan`, slot terbuka) |

---

## Struktur Database & Proyek

### Entitas Database
| Tabel | Primary Key | Keterangan & Relasi |
| --- | --- | --- |
| `user` | `id_user` | Akun admin & pelanggan (`email` unik, `password_hash`, `role`, `refresh_token`) |
| `kategori_layanan` | `id_kategori` | Kategori perawatan (1:N ke `layanan_treatment`) |
| `layanan_treatment` | `id_layanan` | Detail layanan, harga, durasi (FK `id_kategori`) |
| `jadwal_tersedia` | `id_jadwal` | Tanggal, jam mulai–selesai, dan status ketersediaan slot |
| `booking_reservasi` | `id_booking` | Transaksi reservasi & antrean (FK `id_user`, `id_layanan`, `id_jadwal`) |

### Ringkasan Folder
* `index.js`, `routes/api.js` — Entry point Express, pemasangan Swagger, dan seluruh rute REST API.
* `config/`, `.sequelizerc` — Konfigurasi koneksi PostgreSQL/Supabase dan Sequelize CLI.
* `models/`, `migrations/`, `seeders/` — Definisi 5 model, asosiasi, migrasi skema, dan data awal.
* `controller/`, `middleware/` — Logika bisnis, autentikasi JWT, otorisasi role, validasi input, dan *error handling*.
* `helpers/`, `services/` — Utilitas JWT dan manajemen sesi refresh token.
* `docs/openapi.json`, `docs/swagger.js` — Spesifikasi OpenAPI 3.0.3 (33 operasi) dan penyaji Swagger UI.
* `public/` — Antarmuka web admin, pelanggan, dan chatbot Tanya Bea.
* `tests/swagger.test.js`, `scripts/` — *Smoke test* dokumentasi dan skrip utilitas setup.

---

## Progres Mingguan

### Pekan 28 Desember 2026 – 3 Januari 2027

| Tanggal | Progres |
| --- | --- |
| 28 Desember 2026 | Inisialisasi server Express, konfigurasi `.env`, koneksi PostgreSQL, endpoint `/api/health`, serta model dan migrasi untuk 5 entitas utama. |
| 29 Desember 2026 | Menghubungkan relasi model, menerapkan autentikasi JWT + refresh token, otorisasi 2 peran, 5 modul CRUDS lengkap, seeder admin & katalog PAM, Swagger UI, antarmuka web, serta chatbot Tanya Bea. |
| 30 Desember 2026 | Migrasi & seeder database ke Supabase, konfigurasi sertifikat SSL Supabase, deployment produksi ke Vercel (`0152-beau-time-pws.vercel.app`), pengujian endpoint produksi, finalisasi ERD & Use Case Diagram di Google Docs, serta pembaruan `README.md`. |