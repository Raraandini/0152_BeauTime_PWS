"use strict";

// BeauTime PWS
// Data layanan berdasarkan database/seed.sql
// dan beautime_db.sql milik PAM.
// Kategori merupakan tambahan untuk memenuhi CRUDS PWS.

const kategori = [
  [
    "Hair Care",
    "Perawatan rambut dan kulit kepala"
  ],
  [
    "Facial Care",
    "Perawatan wajah"
  ],
  [
    "Nail Care",
    "Perawatan dan dekorasi kuku"
  ]
];

// Kategori, nama layanan, deskripsi, harga, durasi menit
const katalog = [
  [
    "Hair Care",
    "Hair Spa",
    "Perawatan rambut dan kulit kepala",
    85000,
    60
  ],
  [
    "Facial Care",
    "Facial Treatment",
    "Perawatan dan pembersihan kulit wajah",
    100000,
    60
  ],
  [
    "Hair Care",
    "Creambath",
    "Perawatan rambut dengan pijatan kepala",
    65000,
    45
  ],
  [
    "Nail Care",
    "Nail Art",
    "Perawatan dan dekorasi kuku",
    75000,
    60
  ],
  [
    "Hair Care",
    "Haircut",
    "Potong rambut sesuai pilihan pelanggan",
    50000,
    30
  ],
  [
    "Hair Care",
    "Hair Coloring",
    "Pewarnaan rambut sesuai pilihan pelanggan",
    200000,
    120
  ]
];

module.exports = {
  async up(queryInterface) {
    const db = queryInterface.sequelize;

    const hasil = await db.transaction(async (transaction) => {

      const baru = {
        kategori: 0,
        layanan: 0,
        jadwal: 0
      };

      // Fungsi untuk menjalankan query PostgreSQL
      async function query(sql, bind = {}) {
        const [rows] = await db.query(sql, {
          bind,
          transaction
        });

        return rows;
      }

      // Mencegah seeder berjalan bersamaan
      await query(
        "SELECT pg_advisory_xact_lock(152, 290002)"
      );

      // ==========================================
      // 1. MEMERIKSA KATALOG LAMA
      // ==========================================

      const [lama] = await query(`
        SELECT 1
        FROM layanan_treatment
        WHERE lower(trim(nama_layanan)) IN (
          'facial brightening',
          'facial acne',
          'hair cut',
          'eyelash extension'
        )
        HAVING count(
          DISTINCT lower(trim(nama_layanan))
        ) = 4
      `);

      if (lama) {
        throw new Error(
          "Terdeteksi katalog contoh sebelumnya. " +
          "Tinjau data di halaman admin sebelum beralih " +
          "ke katalog PAM. Tidak ada perubahan."
        );
      }

      // ==========================================
      // 2. MENAMBAHKAN KATEGORI LAYANAN
      // ==========================================

      const ids = new Map();

      for (const [nama, deskripsi] of kategori) {

        let [row] = await query(`
          SELECT id_kategori
          FROM kategori_layanan
          WHERE lower(trim(nama_kategori)) = lower($nama)
          ORDER BY id_kategori
          LIMIT 1
        `, { nama });

        // Tambahkan kategori apabila belum tersedia
        if (!row) {

          [row] = await query(`
            INSERT INTO kategori_layanan
              (nama_kategori, deskripsi)
            VALUES
              ($nama, $deskripsi)
            RETURNING id_kategori
          `, {
            nama,
            deskripsi
          });

          baru.kategori++;
        }

        // Simpan ID kategori sesuai database
        ids.set(nama, row.id_kategori);
      }

      // ==========================================
      // 3. MENAMBAHKAN LAYANAN SESUAI PAM
      // ==========================================

      for (
        const [jenis, nama, deskripsi, harga, durasi]
        of katalog
      ) {

        // Periksa layanan agar tidak terduplikasi
        const [ada] = await query(`
          SELECT id_layanan
          FROM layanan_treatment
          WHERE lower(
            replace(trim(nama_layanan), ' ', '')
          ) = lower(
            replace(CAST($nama AS text), ' ', '')
          )
          LIMIT 1
        `, { nama });

        if (ada) {
          continue;
        }

        // Masukkan layanan beserta relasi kategori
        await query(`
          INSERT INTO layanan_treatment
          (
            id_kategori,
            nama_layanan,
            deskripsi,
            harga,
            durasi_menit
          )
          VALUES
          (
            $id,
            $nama,
            $deskripsi,
            $harga,
            $durasi
          )
        `, {
          id: ids.get(jenis),
          nama,
          deskripsi,
          harga,
          durasi
        });

        baru.layanan++;
      }

      // ==========================================
      // 4. MENAMBAHKAN JADWAL TERSEDIA
      // ==========================================

      // Mengikuti pola tiga rentang jam pada data
      // PAM tanggal 26 Desember 2026.
      // Tanggal dibuat otomatis mulai besok
      // sampai tujuh hari ke depan mengikuti WIB.

      const jadwal = await query(`
        WITH hari AS (
          SELECT
            (
              CURRENT_TIMESTAMP
              AT TIME ZONE 'Asia/Jakarta'
            )::date + n AS tanggal
          FROM generate_series(1, 7) AS g(n)
        ),

        jam(mulai, selesai) AS (
          VALUES
            (TIME '09:00', TIME '11:00'),
            (TIME '11:00', TIME '12:30'),
            (TIME '17:00', TIME '19:00')
        )

        INSERT INTO jadwal_tersedia
        (
          tanggal,
          jam_mulai,
          jam_selesai,
          status_tersedia
        )

        SELECT
          h.tanggal,
          s.mulai,
          s.selesai,
          TRUE

        FROM hari h
        CROSS JOIN jam s

        WHERE NOT EXISTS (
          SELECT 1
          FROM jadwal_tersedia j
          WHERE j.tanggal = h.tanggal
            AND j.jam_mulai < s.selesai
            AND j.jam_selesai > s.mulai
        )

        ORDER BY h.tanggal, s.mulai

        RETURNING id_jadwal
      `);

      baru.jadwal = jadwal.length;

      return baru;
    });

    console.log("Data baru BeauTime", hasil);
  },

  // ==========================================
  // 5. PERLINDUNGAN DATA RESERVASI
  // ==========================================

  async down() {
    throw new Error(
      "Penghapusan otomatis dinonaktifkan " +
      "untuk melindungi data reservasi."
    );
  }
};