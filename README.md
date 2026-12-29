# BeauTime • Reservasi dan antrean salon

**Rara Andini Batrisyia · 20240140152**  
Proyek akhir individu Pengembangan Web Service (PWS) · Semester 5

[Progres mingguan](#progres-mingguan) · [Instalasi lokal](#instalasi-lokal) · [Penggunaan API](#penggunaan-api) · [Pengujian](#pengujian) · [Riwayat commit](https://github.com/Raraandini/0152_BeauTime_PWS/commits/main/)

BeauTime membantu pelanggan memilih perawatan salon, mencari jadwal yang tersedia, dan memantau nomor antrean. Admin mengelola pelanggan, kategori, layanan, jadwal, dan status reservasi. Pembayaran dilakukan langsung di salon.

Versi PWS mengadaptasi alur reservasi dan enam layanan dari [BeauTime PAM](https://github.com/Raraandini/0152_API_BeauTime). API menggunakan **Node.js, Express.js, PostgreSQL, dan Sequelize**. Aplikasi web dan dokumentasi Swagger tersedia melalui server Express yang sama.


## Fitur dan hak akses

Lima modul mendukung tambah, baca, ubah, hapus, dan cari (CRUDS). Operasi tiap peran mengikuti alur reservasi salon.

| Modul | Admin | Pelanggan | Pencarian dan filter |
| --- | --- | --- | --- |
| Pelanggan | Mengelola akun pelanggan | Melihat serta memperbarui profil sendiri melalui menu Profil | Nama, email atau nomor HP |
| Kategori | Mengelola kategori perawatan | Melihat kategori | Nama kategori |
| Layanan | Mengelola perawatan, harga, durasi dan kategori | Memilih layanan dan melihat detail | Nama layanan, nama kategori atau ID kategori |
| Jadwal | Mengatur jam operasional dan ketersediaan slot | Melihat jadwal mendatang | Tanggal dan ketersediaan |
| Booking | Melihat semua antrean dan memperbarui status | Membuat, melihat dan membatalkan reservasi sendiri | Nomor antrean, nama pelanggan, layanan atau status |

**Tanya Bea** adalah chatbot berbasis aturan. Setelah pengguna masuk, Bea membaca harga, jadwal dan reservasi dari API sesuai hak akses akun. Pelanggan dapat bertanya *“Jadwal besok”* atau *“Status booking”*. Admin dapat mengetik *“Booking”* untuk melihat jumlah reservasi per status.

### Alur reservasi

Pilih satu layanan dan satu slot yang cukup panjang untuk perawatan. Sistem memberikan nomor antrean berformat `BT-YYYYMMDD-NNN` berdasarkan tanggal layanan. Semua jam salon menggunakan WIB.

```mermaid
flowchart TD
    A["Menunggu"] -->|"Admin memulai layanan"| B["Diproses"]
    B -->|"Admin menuntaskan layanan"| C["Selesai"]
    A -->|"Pelanggan membatalkan sebelum jam mulai"| D["Dibatalkan"]
    D --> E["Slot tersedia kembali"]
```

Satu slot hanya boleh memiliki satu reservasi yang belum dibatalkan. Pelanggan hanya bisa membatalkan reservasi miliknya yang masih berstatus `Menunggu` sebelum jam mulai. Sistem membuka kembali slot dan mempertahankan riwayat pembatalan.

### Katalog awal

| Kategori | Layanan | Durasi | Harga |
| --- | --- | ---: | ---: |
| Hair Care | Haircut | 30 menit | Rp50.000 |
| Hair Care | Creambath | 45 menit | Rp65.000 |
| Hair Care | Hair Spa | 60 menit | Rp85.000 |
| Hair Care | Hair Coloring | 120 menit | Rp200.000 |
| Facial Care | Facial Treatment | 60 menit | Rp100.000 |
| Nail Care | Nail Art | 60 menit | Rp75.000 |

## Instalasi lokal

**Jika proyek sudah terpasang** dan katalog sudah berisi enam layanan, aktifkan PostgreSQL dan jalankan `node index.js` dari folder utama. Lewati migrasi dan seeder bila skema serta data awal sudah tersedia.

### 1. Siapkan proyek baru

Gunakan Git, Node.js beserta npm, dan PostgreSQL. Contoh perintah menggunakan PowerShell dan Node.js 24.

```powershell
git clone https://github.com/Raraandini/0152_BeauTime_PWS.git
Set-Location .\0152_BeauTime_PWS
npm ci
node scripts/setup-env.js
```

Buat database `beautime_pws` melalui pgAdmin. Buka `.env` di editor dan sesuaikan konfigurasi di bawah. Skrip penyiapan mempertahankan `.env` yang sudah ada.

| Variabel | Konfigurasi lokal |
| --- | --- |
| `NODE_ENV`, `PORT` | Gunakan `development` dan `3002` untuk mengikuti contoh di halaman ini. |
| `DB_HOST`, `DB_PORT` | Biasanya `localhost` dan `5432`. |
| `DB_DATABASE`, `DB_DIALECT` | Gunakan `beautime_pws` dan `postgres`. |
| `DB_USER`, `DB_PASS` | Isi sesuai akun PostgreSQL lokal. |
| `POSTGRES_URL` | Kosongkan saat menggunakan parameter database lokal di atas. |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | Dua kunci acak berbeda. Pastikan keduanya terisi. |
| `JWT_EXPIRES`, `JWT_REFRESH_EXPIRES` | Contoh masa berlaku token akses `15m` dan token pembaruan `7d`. |
| `ADMIN_NAMA`, `ADMIN_EMAIL`, `ADMIN_NO_HP` | Data akun admin awal. Gunakan alamat email valid dan nomor HP sepanjang 10–15 digit. |
| `ADMIN_PASSWORD` | Kata sandi admin awal, minimal 12 karakter. |

Simpan kredensial di `.env` lokal. Jangan sertakan kata sandi, kunci JWT, token sesi, atau URL privat database dalam commit maupun tangkapan layar.

### 2. Buat tabel dan masukkan data awal

Jalankan perintah ini untuk instalasi baru. Hentikan proses bila suatu langkah gagal agar kesalahan dapat diperiksa sebelum melanjutkan.

```powershell
npx sequelize-cli db:migrate --env development
npx sequelize-cli db:migrate:status --env development
npx sequelize-cli db:seed --seed 20261229000100-admin.js --env development
npx sequelize-cli db:seed --seed 20261229000200-katalog-jadwal-pam.js --env development
```

Kelima migrasi tabel harus berstatus `up`. Seeder pertama menyiapkan akun admin dari konfigurasi lokal. Seeder kedua menambahkan tiga kategori, enam layanan dan hingga 21 slot untuk tujuh hari mulai besok. Pola jamnya 09.00–11.00, 11.00–12.30 dan 17.00–19.00 WIB. Slot yang bertabrakan dengan jadwal lama dilewati.

Jika katalog sudah ada tetapi tanggal jadwal telah lewat, admin dapat menambah jadwal mendatang dari menu **Jadwal**.

### 3. Jalankan server

```powershell
node index.js
```

| Halaman | Alamat lokal |
| --- | --- |
| Website admin dan pelanggan | [Buka BeauTime](http://localhost:3002/) |
| Kesehatan API dan database | [GET /api/health](http://localhost:3002/api/health) |
| Dokumentasi interaktif | [Swagger UI](http://localhost:3002/api-docs) |
| Spesifikasi OpenAPI | [openapi.json](http://localhost:3002/openapi.json) |

Gunakan port yang tampil di terminal bila nilainya berbeda. Koneksi PostgreSQL yang berhasil menghasilkan HTTP `200` dengan `data.database` bernilai `connected`. Jika API mengembalikan HTTP `503`, periksa layanan PostgreSQL dan konfigurasi database.

## Penggunaan API

Alamat dasar lokal adalah `http://localhost:3002/api`. Swagger menampilkan **33 operasi**. Kolom rute di bawah menggunakan alamat dasar tersebut.

### Akun dan autentikasi

| Metode | Rute | Fungsi |
| --- | --- | --- |
| GET | `/health` | Memeriksa server dan database tanpa autentikasi |
| POST | `/auth/register` | Mendaftarkan pelanggan |
| POST | `/auth/login` | Mendapatkan access token dan refresh token |
| POST | `/auth/refresh` | Menukar refresh token aktif dengan pasangan token baru |
| POST | `/auth/logout` | Mencabut sesi dengan refresh token terbaru |
| GET, PUT | `/auth/me` | Membaca atau mengubah profil sendiri |
| PUT | `/auth/password` | Mengubah kata sandi lalu masuk kembali |

### Lima modul CRUDS

Setiap modul menyediakan `GET` dan `POST` pada rute daftar, serta `GET`, `PUT` dan `DELETE` pada rute detail. Pencarian menggunakan parameter pada `GET` daftar. Ganti `{id}` dengan ID yang dikembalikan API.

| Daftar | Detail | Contoh pencarian |
| --- | --- | --- |
| `/pelanggan` | `/pelanggan/{id}` | `GET /pelanggan?keyword=Rara` |
| `/kategori` | `/kategori/{id}` | `GET /kategori?keyword=Hair` |
| `/layanan` | `/layanan/{id}` | `GET /layanan?keyword=Spa` |
| `/jadwal` | `/jadwal/{id}` | `GET /jadwal?tersedia_saja=true` |
| `/booking` | `/booking/{id}` | `GET /booking?keyword=Menunggu` |

Pencarian layanan juga menerima `id_kategori`. Pencarian jadwal menerima `tanggal` berformat `YYYY-MM-DD`. Respons `200` dengan `data: []` menunjukkan tidak ada data yang cocok dalam cakupan akses pengguna.

### Contoh reservasi melalui Swagger UI

1. Buka [Swagger UI](http://localhost:3002/api-docs). Pilih `POST /auth/register`, tekan **Try it out**, isi data pelanggan uji, lalu **Execute**. Lewati pendaftaran bila akun sudah ada.
2. Jalankan `POST /auth/login` menggunakan email dan kata sandi pelanggan. Salin `data.access_token`. Klik **Authorize**, tempel nilai token tanpa awalan `Bearer`, lalu konfirmasi.
3. Jalankan `GET /auth/me` untuk memeriksa peran akun. Ambil `id_layanan` dari `GET /layanan` dan `id_jadwal` dari `GET /jadwal?tersedia_saja=true`. Contohnya, Hair Coloring memerlukan slot setidaknya 120 menit.
4. Buka `POST /booking` dan kirim dua ID tersebut. Angka pada contoh hanya ilustrasi.

```json
{
  "id_layanan": 1,
  "id_jadwal": 2
}
```

5. Periksa HTTP `201`, `data.nomor_antrean` dan status `Menunggu`. Simpan `id_booking` untuk membuka `GET /booking/{id}`.
6. Untuk menguji pembatalan, gunakan `DELETE /booking/{id}` sebelum jam mulai. Pastikan slot tersedia kembali. Gunakan reservasi terpisah untuk menguji perubahan status oleh admin.
7. Masuk sebagai admin dan ganti token pada **Authorize**. Gunakan `PUT /booking/{id}` dengan `status_booking` bernilai `Diproses` saat pelayanan mulai, kemudian `Selesai` setelah perawatan selesai.

Saat memperbarui sesi, kirim `refresh_token` pada body JSON ke `POST /auth/refresh`. Simpan kedua token baru dan perbarui **Authorize**. Untuk keluar, gunakan `refresh_token` terbaru pada `POST /auth/logout`.

## Pengujian

Jalankan pengujian dokumentasi dari folder utama proyek.

```powershell
node --test tests/swagger.test.js
```

Pengujian ini membandingkan rute Express dengan OpenAPI dan memeriksa respons dasar menggunakan pengganti koneksi database. Lanjutkan dengan pengujian langsung di Swagger untuk memeriksa data dan hak akses.

| Skenario uji | Hasil yang diharapkan |
| --- | --- |
| Memanggil `GET /auth/me` tanpa token | HTTP `401` |
| Pelanggan mengakses daftar seluruh pelanggan | HTTP `403` |
| Memesan layanan 120 menit pada slot 90 menit | HTTP `400` |
| Memesan slot yang sudah terisi | HTTP `409` |
| Pelanggan mengakses detail reservasi milik akun lain | HTTP `404` |
| Membatalkan reservasi sendiri yang masih menunggu sebelum jam mulai | Status berubah menjadi `Dibatalkan` dan slot terbuka kembali |

## Struktur data

| Tabel | Primary key | Relasi dan fungsi |
| --- | --- | --- |
| `user` | `id_user` | Menyimpan akun admin dan pelanggan dengan email unik. |
| `kategori_layanan` | `id_kategori` | Satu kategori memiliki banyak layanan. |
| `layanan_treatment` | `id_layanan` | Merujuk kategori melalui `id_kategori` dan menyimpan harga serta durasi. |
| `jadwal_tersedia` | `id_jadwal` | Menyimpan tanggal, rentang jam dan ketersediaan slot. |
| `booking_reservasi` | `id_booking` | Menghubungkan pengguna, layanan dan jadwal melalui `id_user`, `id_layanan` dan `id_jadwal`. |

## Struktur proyek

| Lokasi | Isi |
| --- | --- |
| `index.js`, `routes/api.js` | Server Express, halaman web dan rute REST API |
| `config/`, `.sequelizerc` | Koneksi PostgreSQL dan konfigurasi Sequelize CLI |
| `models/`, `migrations/`, `seeders/` | Definisi model, relasi, perubahan skema dan data awal |
| `controller/`, `middleware/` | Aturan bisnis, pembatasan akses, validasi dan penanganan kesalahan |
| `helpers/`, `services/` | Pemrosesan JWT dan pengelolaan sesi |
| `public/` | Antarmuka admin, pelanggan dan chatbot Bea |
| `docs/`, `tests/`, `scripts/` | OpenAPI, Swagger UI, pengujian dan utilitas proyek |

## Progres mingguan

### Pekan 28 Desember 2026 – 3 Januari 2027

| Tanggal | Progres |
| --- | --- |
| 28 Desember 2026 | Menyiapkan server Express, konfigurasi lingkungan, koneksi PostgreSQL, pemeriksaan kesehatan API, model dan migrasi untuk lima entitas utama. |
| 29 Desember 2026 | Menghubungkan model, menerapkan autentikasi JWT dan hak akses dua peran, serta melengkapi lima modul CRUDS. Menjalankan migrasi dan seeder admin serta katalog PAM. |
| 29 Desember 2026 | Menambahkan Swagger UI, website admin dan pelanggan, serta chatbot Tanya Bea. Memeriksa koneksi database, tampilan enam layanan, dan riwayat reservasi Haircut pada kedua akun. |

**Tahap berikutnya** mencakup pengujian lengkap API melalui Swagger, dokumentasi hasil, deployment ke Supabase dan Vercel, serta penyelesaian diagram proyek.
