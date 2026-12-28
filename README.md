# BeauTime API + Swagger

Project Express.js dan Sequelize dengan relasi User, Kategori Layanan, Layanan Treatment, Jadwal Tersedia, dan Booking Reservasi serta autentikasi JWT.

Project ini merupakan pengembangan dari project akhir PAM BeauTime yang disesuaikan dengan pedoman PWS.

## Menjalankan di lokal

1. Clone repository dan buka folder project di VS Code.
2. Jalankan `npm ci` (atau `npm install`).
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi PostgreSQL dan JWT. Pastikan database sudah dibuat.
4. Jalankan migration menggunakan `npx sequelize-cli db:migrate`.
5. Jalankan `npm start` (atau `node index.js`).
6. Setelah integrasi Swagger selesai, buka [http://localhost:3000/api-docs](http://localhost:3000/api-docs). JSON OpenAPI tersedia melalui `/openapi.json`.

## Pengujian melalui Swagger UI

1. Lakukan registrasi dengan mengisi nama, email, nomor HP, dan password.
2. Lakukan login menggunakan email dan password yang terdaftar, kemudian salin access token.
3. Klik **Authorize**, masukkan access token, lalu klik **Authorize** dan **Close**.
4. Tambahkan kategori, layanan treatment, dan jadwal tersedia menggunakan akun admin.
5. Lakukan reservasi menggunakan akun pelanggan.
6. Uji operasi GET, POST, PUT, dan DELETE sesuai hak akses pengguna.
7. Uji refresh token, logout, validasi input, dan pencegahan double booking.

Pengujian dilakukan setelah seluruh endpoint selesai diintegrasikan.

## Deployment Vercel

Hubungkan repository GitHub dengan Vercel, kemudian konfigurasi environment variable PostgreSQL dan JWT sesuai project.

Express app diekspor melalui `module.exports = app`. Setelah deployment berhasil, dokumentasi API dapat diakses melalui `/api-docs` dan `/openapi.json` pada domain Vercel.

## Requirement

- `models/`: model Sequelize dan relasi antartabel.
- `migrations/`: struktur tabel database BeauTime.
- `helpers/jwt.js`: JWT access token dan refresh token.
- `controller/`: autentikasi dan pengelolaan data BeauTime.
- `middleware/`: autentikasi, otorisasi role, validasi, dan error handling.
- `routes/api.js`: integrasi endpoint REST API.
- `docs/`: dokumentasi Swagger dan OpenAPI.
- `index.js`: konfigurasi Express dan integrasi API.
- `.env.example`: contoh konfigurasi tanpa credential asli.
- `tests/`: pengujian API.
- `package.json`: dependency dan script project.

## Batas pengujian

Pengujian database, autentikasi JWT, operasi CRUD, Swagger UI, dan deployment Vercel belum dilakukan secara menyeluruh.

File `.env`, credential database, JWT secret, dan folder `node_modules` tidak boleh diunggah ke GitHub.

## Progress Pengerjaan

### 28 Desember 2026

- [x] Inisialisasi project Express.js.
- [x] Konfigurasi PostgreSQL dan Sequelize.
- [x] Pembuatan model dan migration User.
- [x] Pembuatan model dan migration Kategori Layanan.
- [x] Pembuatan model dan migration Layanan Treatment.
- [x] Pembuatan model dan migration Jadwal Tersedia.
- [x] Pembuatan model dan migration Booking Reservasi.
- [x] Integrasi model dan relasi antartabel.
- [x] Implementasi helper JWT access dan refresh token.
- [x] Implementasi registrasi pelanggan menggunakan bcrypt.
- [x] Validasi input registrasi.

Jumlah commit: 11 dari target 25 commit.

### 29 Desember 2026

- [ ] Finalisasi autentikasi pengguna.
- [ ] Finalisasi middleware dan controller.
- [ ] Integrasi seluruh endpoint API.
- [ ] Dokumentasi Swagger.
- [ ] Pengujian API.
- [ ] Deployment Vercel.
- [ ] Finalisasi project dan target 25 commit.
