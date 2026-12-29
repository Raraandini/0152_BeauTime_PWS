"use strict";

require("dotenv").config({ quiet: true });

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { sequelize: db } = require("../config/db");

const terapkan =
  process.argv.length === 3 &&
  process.argv[2] === "--terapkan";

const kategoriLama = [
  ["Hair Care", "Perawatan rambut dan kulit kepala"],
  ["Facial Care", "Perawatan wajah"],
  ["Nail Care", "Perawatan kuku tangan dan kaki"],
  ["Body Care", "Perawatan tubuh dan relaksasi"],
  ["Eyelash Care", "Perawatan bulu mata"]
];

// Data seeder lama
const contoh = [
  ["Hair Care", "Hair Spa",
    "Masker rambut dan pijat kulit kepala", 150000, 60],

  ["Hair Care", "Creambath",
    "Perawatan rambut dengan krim dan pijatan", 100000, 45],

  ["Hair Care", "Hair Cut",
    "Potong rambut dan penataan sederhana", 75000, 30],

  ["Hair Care", "Hair Coloring",
    "Pewarnaan rambut satu warna", 350000, 120],

  ["Facial Care", "Facial Brightening",
    "Pembersihan wajah dan masker pencerah", 175000, 60],

  ["Facial Care", "Facial Acne",
    "Perawatan lembut untuk wajah berjerawat", 150000, 60],

  ["Nail Care", "Manicure",
    "Perawatan dan pembentukan kuku tangan", 75000, 30],

  ["Nail Care", "Pedicure",
    "Perawatan dan pembentukan kuku kaki", 85000, 45],

  ["Nail Care", "Nail Art",
    "Dekorasi kuku dengan motif pilihan", 120000, 60],

  ["Body Care", "Body Massage",
    "Pijat relaksasi seluruh tubuh", 200000, 90],

  ["Body Care", "Body Scrub",
    "Perawatan tubuh dengan lulur", 150000, 60],

  ["Eyelash Care", "Eyelash Extension",
    "Pemasangan bulu mata bergaya natural", 250000, 90]
];

// Data asli BeauTime PAM
const pam = [
  ["Hair Spa", "Hair Spa",
    "Perawatan rambut dan kulit kepala", 85000, 60],

  ["Facial Brightening", "Facial Treatment",
    "Perawatan dan pembersihan kulit wajah", 100000, 60],

  ["Creambath", "Creambath",
    "Perawatan rambut dengan pijatan kepala", 65000, 45],

  ["Nail Art", "Nail Art",
    "Perawatan dan dekorasi kuku", 75000, 60],

  ["Hair Cut", "Haircut",
    "Potong rambut sesuai pilihan pelanggan", 50000, 30],

  ["Hair Coloring", "Hair Coloring",
    "Pewarnaan rambut sesuai pilihan pelanggan", 200000, 120]
];

const polaLama = [
  "09:00-10:00",
  "10:00-11:00",
  "11:00-12:00",
  "13:00-15:00",
  "15:00-16:30",
  "16:30-18:00"
];

async function jalankan() {

  if (
    db.getDialect() !== "postgres" ||
    !["localhost", "127.0.0.1", "::1"].includes(db.config.host) ||
    process.env.NODE_ENV === "production"
  ) {
    throw Error("Gunakan PostgreSQL lokal untuk pengembangan.");
  }

  return db.transaction(async transaction => {

    async function sql(teks, bind = {}) {
      const [rows] = await db.query(teks, {
        bind,
        transaction
      });

      return rows;
    }

    if (!terapkan) {
      await sql(
        "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"
      );
    }

    const [info] = await sql(
      "SELECT current_database() AS nama"
    );

    if (info.nama !== "beautime_pws") {
      throw Error("Database tujuan harus beautime_pws.");
    }

    if (terapkan) {
      await sql("SET LOCAL lock_timeout = '5s'");

      await sql(
        "SELECT pg_advisory_xact_lock(152, 290002)"
      );

      await sql(`
        LOCK TABLE kategori_layanan,
        layanan_treatment,
        jadwal_tersedia,
        booking_reservasi
        IN SHARE ROW EXCLUSIVE MODE
      `);
    }

    // Membaca kondisi database
    const kategori = await sql(
      "SELECT * FROM kategori_layanan"
    );

    const layanan = await sql(
      "SELECT * FROM layanan_treatment"
    );

    const jadwal = await sql(`
      SELECT
        id_jadwal,
        tanggal::text AS tanggal,
        jam_mulai::text AS mulai,
        jam_selesai::text AS selesai,
        status_tersedia,
        tanggal - MIN(tanggal) OVER () AS hari,
        tanggal >
          (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date
          AS mendatang
      FROM jadwal_tersedia
      ORDER BY tanggal, jam_mulai
    `);

    const [b] = await sql(`
      SELECT count(*)::int AS jumlah
      FROM booking_reservasi
    `);

    console.log(
      "Database", info.nama,
      "| Kategori", kategori.length,
      "| Layanan", layanan.length,
      "| Jadwal", jadwal.length,
      "| Booking", b.jumlah
    );

    console.table(
      layanan.map(x => ({
        nama: x.nama_layanan,
        harga: x.harga,
        menit: x.durasi_menit
      }))
    );

    // Periksa apakah katalog sudah sesuai PAM
    if (
      layanan.length === 6 &&
      pam.every(([, nama, deskripsi, harga, menit]) =>
        layanan.some(x =>
          x.nama_layanan === nama &&
          x.deskripsi === deskripsi &&
          Number(x.harga) === harga &&
          x.durasi_menit === menit
        )
      )
    ) {
      return "Enam layanan PAM sudah sesuai. Tidak ada perubahan.";
    }

    // Lindungi seluruh riwayat booking
    if (b.jumlah > 0) {
      throw Error(
        "Ada riwayat booking. Katalog lama dipertahankan."
      );
    }

    // Pastikan data benar-benar berasal dari seeder lama
    const cocok =
      kategori.length === 5 &&
      layanan.length === 12 &&

      kategoriLama.every(([nama, d]) =>
        kategori.some(k =>
          k.nama_kategori === nama &&
          k.deskripsi === d
        )
      ) &&

      contoh.every(([jenis, nama, d, harga, menit]) =>
        layanan.some(x =>
          x.nama_layanan === nama &&
          x.deskripsi === d &&
          Number(x.harga) === harga &&
          x.durasi_menit === menit &&
          kategori.some(k =>
            k.id_kategori === x.id_kategori &&
            k.nama_kategori === jenis
          )
        )
      );

    if (!cocok) {
      throw Error(
        "Katalog berbeda dari 12 data contoh asli. Periksa perubahan admin."
      );
    }

    // Periksa jadwal lama
    const gantiJam =
      jadwal.length === 42 &&
      jadwal.every((j, i) =>
        j.mendatang &&
        j.status_tersedia &&
        j.hari === Math.floor(i / 6) &&
        j.mulai + "-" + j.selesai ===
          polaLama[i % 6].replace(/\d\d:\d\d/g, "$&:00")
      );

    const tambahJam = gantiJam || jadwal.length === 0;

    console.log(
      "Rencana: perbarui 6 layanan, hapus 6 layanan contoh dan 2 kategori kosong."
    );

    console.log(
      gantiJam
        ? "Ganti 42 slot contoh terbuka dengan 21 slot PAM."
        : tambahJam
          ? "Tambahkan 21 slot PAM."
          : "Seluruh jadwal yang ada dipertahankan."
    );

    // Mode pemeriksaan saja
    if (!terapkan) {
      return "SIAP. Pratinjau saja, database belum diubah.";
    }

    // Membuat backup otomatis
    const folder = fs.mkdtempSync(
      path.join(os.homedir(), "BeauTime-backup-")
    );

    const file = path.join(
      folder,
      "katalog-sebelum-PAM.json"
    );

    fs.writeFileSync(
      file,
      JSON.stringify({ kategori, layanan, jadwal }, null, 2),
      { flag: "wx", mode: 0o600 }
    );

    console.log("Cadangan katalog dan jadwal", file);

    // Memperbarui enam layanan sesuai PAM
    for (
      const [lama, nama, deskripsi, harga, menit]
      of pam
    ) {
      await sql(`
        UPDATE layanan_treatment
        SET
          nama_layanan = $nama,
          deskripsi = $deskripsi,
          harga = $harga,
          durasi_menit = $menit
        WHERE nama_layanan = $lama
      `, {
        lama,
        nama,
        deskripsi,
        harga,
        menit
      });
    }

    // Menghapus enam layanan contoh yang tidak ada di PAM
    await sql(`
      DELETE FROM layanan_treatment
      WHERE nama_layanan IN (
        'Facial Acne',
        'Manicure',
        'Pedicure',
        'Body Massage',
        'Body Scrub',
        'Eyelash Extension'
      )
    `);

    // Menghapus kategori contoh yang kosong
    await sql(`
      DELETE FROM kategori_layanan
      WHERE nama_kategori IN (
        'Body Care',
        'Eyelash Care'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM layanan_treatment l
        WHERE l.id_kategori =
          kategori_layanan.id_kategori
      )
    `);

    await sql(`
      UPDATE kategori_layanan
      SET deskripsi = 'Perawatan dan dekorasi kuku'
      WHERE nama_kategori = 'Nail Care'
    `);

    // Mengganti jadwal hanya jika masih sama
    // dengan 42 jadwal contoh awal
    if (gantiJam) {
      await sql(`
        DELETE FROM jadwal_tersedia
        WHERE id_jadwal = ANY($ids::int[])
      `, {
        ids: jadwal.map(j => j.id_jadwal)
      });
    }

    if (tambahJam) {
      await sql(`
        INSERT INTO jadwal_tersedia
        (
          tanggal,
          jam_mulai,
          jam_selesai,
          status_tersedia
        )
        SELECT
          (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta')::date + n,
          awal,
          akhir,
          TRUE
        FROM generate_series(1,7) AS g(n)
        CROSS JOIN (
          VALUES
            (TIME '09:00', TIME '11:00'),
            (TIME '11:00', TIME '12:30'),
            (TIME '17:00', TIME '19:00')
        ) AS s(awal,akhir)
        ORDER BY n, awal
      `);
    }

    // Verifikasi hasil akhir
    const [akhir] = await sql(`
      SELECT
        (
          SELECT count(*)::int FROM kategori_layanan
        ) AS kategori,
        (
          SELECT count(*)::int FROM layanan_treatment
        ) AS layanan,
        (
          SELECT count(*)::int FROM jadwal_tersedia
        ) AS jadwal
    `);

    if (
      akhir.kategori !== 3 ||
      akhir.layanan !== 6 ||
      akhir.jadwal !== (tambahJam ? 21 : jadwal.length)
    ) {
      throw Error(
        "Jumlah data tidak sesuai. Transaksi dibatalkan."
      );
    }

    return (
      "Berhasil. 3 kategori, 6 layanan PAM, " +
      akhir.jadwal +
      " jadwal."
    );
  });
}

jalankan()
  .then(pesan => console.log(pesan))
  .catch(err => {
    console.error("Berhenti:", err.message);
    process.exitCode = 1;
  })
  .finally(() => db.close());