"use strict";

const fs = require("node:fs");
const path = require("node:path");
const router = require("express").Router();

const file = path.join(__dirname, "openapi.json");

const spec = JSON.parse(
  fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "")
);

const api = spec.paths;
const schema = spec.components.schemas;
const json = "application/json";

// ==========================================
// 1. DATA KATEGORI LAYANAN
// ==========================================

// ID dan tanggal hanya untuk contoh dokumentasi.

const kategori = [
  [
    1,
    "Hair Care",
    "Perawatan rambut dan kulit kepala"
  ],
  [
    2,
    "Facial Care",
    "Perawatan wajah"
  ],
  [
    3,
    "Nail Care",
    "Perawatan dan dekorasi kuku"
  ]
].map(([id_kategori, nama_kategori, deskripsi]) => ({
  id_kategori,
  nama_kategori,
  deskripsi
}));

// ==========================================
// 2. DATA LAYANAN ASLI BEAUTIME PAM
// ==========================================

const layanan = [
  [
    1,
    1,
    "Hair Spa",
    "Perawatan rambut dan kulit kepala",
    85000,
    60
  ],
  [
    5,
    2,
    "Facial Treatment",
    "Perawatan dan pembersihan kulit wajah",
    100000,
    60
  ],
  [
    2,
    1,
    "Creambath",
    "Perawatan rambut dengan pijatan kepala",
    65000,
    45
  ],
  [
    9,
    3,
    "Nail Art",
    "Perawatan dan dekorasi kuku",
    75000,
    60
  ],
  [
    3,
    1,
    "Haircut",
    "Potong rambut sesuai pilihan pelanggan",
    50000,
    30
  ],
  [
    4,
    1,
    "Hair Coloring",
    "Pewarnaan rambut sesuai pilihan pelanggan",
    200000,
    120
  ]
].map(([
  id_layanan,
  id_kategori,
  nama_layanan,
  deskripsi,
  harga,
  durasi_menit
]) => ({
  id_layanan,
  id_kategori,
  nama_layanan,
  deskripsi,
  harga: harga.toFixed(2),
  durasi_menit,

  kategori: {
    id_kategori,
    nama_kategori:
      kategori[id_kategori - 1].nama_kategori
  }
}));

// ==========================================
// 3. CONTOH JADWAL TERSEDIA
// ==========================================

const jadwal = [
  ["09:00:00", "11:00:00"],
  ["11:00:00", "12:30:00"],
  ["17:00:00", "19:00:00"]
].map(([jam_mulai, jam_selesai], i) => ({
  id_jadwal: i + 1,
  tanggal: "2030-08-20",
  jam_mulai,
  jam_selesai,
  status_tersedia: true,
  bisa_dipesan: true
}));

// ==========================================
// 4. CONTOH RESPONSE GET
// ==========================================

function contohGet(rute, message, data) {
  const media =
    api[rute].get.responses["200"].content[json];

  delete media.examples;

  media.example = {
    success: true,
    message,
    data
  };
}

contohGet(
  "/kategori",
  "Data kategori berhasil diambil",
  kategori
);

contohGet(
  "/layanan",
  "Data layanan berhasil diambil",
  layanan
);

contohGet(
  "/jadwal",
  "Data jadwal berhasil diambil",
  jadwal
);

api["/layanan"].get.description =
  "Admin dan pelanggan. Kosongkan filter untuk melihat semua layanan. " +
  "Coba keyword Hair Spa atau Nail Care. ID pada contoh hanya ilustrasi.";

// ==========================================
// 5. MENGOSONGKAN FILTER OTOMATIS
// ==========================================

for (const rute of ["/layanan", "/jadwal"]) {
  for (const p of api[rute].get.parameters || []) {

    if (["id_kategori", "tanggal"].includes(p.name)) {
      delete p.example;
      delete p.schema.example;
    }

  }
}

// ==========================================
// 6. CONTOH REQUEST BODY LAYANAN
// ==========================================

const pilihan = Object.fromEntries(
  layanan.map(x => {

    const {
      id_kategori,
      nama_layanan,
      deskripsi,
      durasi_menit
    } = x;

    return [
      nama_layanan,
      {
        summary: nama_layanan,

        value: {
          id_kategori,
          nama_layanan,
          deskripsi,
          harga: Number(x.harga),
          durasi_menit
        }
      }
    ];
  })
);

// Contoh request untuk POST dan PUT

for (const op of [
  api["/layanan"].post,
  api["/layanan/{id}"].put
]) {

  const media = op.requestBody.content[json];

  delete media.example;

  media.examples = pilihan;
}

api["/layanan"].post.description =
  "Khusus admin. Periksa id_kategori melalui GET /kategori. " +
  "Jika layanan sudah ada, gunakan GET /layanan untuk mengeceknya.";

// ==========================================
// 7. PENYESUAIAN SCHEMA OPENAPI
// ==========================================

function isi(nama, data) {
  const properti = schema[nama].properties;

  for (const [k, v] of Object.entries(data)) {

    if (properti[k] && !properti[k].$ref) {
      properti[k].example = v;
    }

  }
}

// Schema kategori

for (const k of [
  "KategoriInput",
  "Kategori",
  "DetailKategori"
]) {
  isi(k, kategori[0]);
}

// Schema layanan

isi(
  "LayananInput",
  pilihan["Hair Spa"].value
);

isi("LayananRingkas", layanan[0]);

isi("Layanan", layanan[0]);

// Schema jadwal

for (const k of [
  "JadwalInput",
  "UbahJadwalInput",
  "Jadwal",
  "JadwalBaca"
]) {
  isi(k, jadwal[0]);
}

// ==========================================
// 8. SCHEMA BOOKING DAN ANTREAN
// ==========================================

for (const k of [
  "Booking",
  "DetailBooking"
]) {

  isi(k, {
    ...layanan[0],
    ...jadwal[0],

    harga: 85000,
    nomor_antrean: "BT-20300820-001",
    status_booking: "Menunggu",
    created_at: "2030-08-19T06:00:00Z"
  });

}

api["/booking"].post.description =
  "Khusus pelanggan. Ambil id_layanan dari GET /layanan dan id_jadwal dari " +
  "GET /jadwal?tersedia_saja=true. Pilih slot yang cukup untuk durasi layanan. " +
  "ID pelanggan berasal dari sesi. Nomor antrean dibuat otomatis.";

// ==========================================
// 9. KONFIGURASI SWAGGER UI
// ==========================================

const cdn =
  "https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0";

// Endpoint OpenAPI JSON

router.get("/openapi.json", (req, res) => {
  res.set("Cache-Control", "no-store").json(spec);
});

// Swagger hanya ditampilkan di /api-docs

router.get("/api-docs", (req, res) => {

  res.type("html").send(`<!doctype html>
<html lang="id">

<head>
  <meta charset="utf-8">

  <meta
    name="viewport"
    content="width=device-width,initial-scale=1"
  >

  <title>BeauTime | Dokumentasi API</title>

  <link
    rel="stylesheet"
    href="${cdn}/swagger-ui.css"
  >

  <style>
    body {
      margin: 0;
      background: #fafafa;
    }

    header {
      background: #402436;
      color: white;
      padding: 16px 5%;
      font: 16px system-ui;
    }

    header a {
      color: #ffdeec;
      margin-left: 16px;
    }
  </style>
</head>

<body>

  <header>
    <strong>BeauTime</strong>

    <a href="/">Website</a>

    <a href="/openapi.json">OpenAPI JSON</a>
  </header>

  <main id="swagger-ui"></main>

  <script src="${cdn}/swagger-ui-bundle.js"></script>

  <script>

    if (typeof SwaggerUIBundle === "undefined") {

      document.getElementById("swagger-ui").textContent =
        "Swagger UI gagal dimuat. Periksa koneksi internet.";

    } else {

      SwaggerUIBundle({
        url: "/openapi.json",
        dom_id: "#swagger-ui",
        deepLinking: true,
        persistAuthorization: false,
        validatorUrl: null,
        docExpansion: "list",
        displayRequestDuration: true
      });

    }

  </script>

</body>
</html>`);

});

module.exports = router;

// ==========================================
// 10. MEMPERBARUI FILE OPENAPI.JSON
// ==========================================

// Hanya dijalankan melalui perintah manual --simpan

if (
  require.main === module &&
  process.argv.includes("--simpan")
) {

  // Membuat backup otomatis
  const backup = fs.mkdtempSync(
    path.join(
      require("node:os").homedir(),
      "BeauTime-docs-"
    )
  );

  fs.copyFileSync(
    file,
    path.join(backup, "openapi.json")
  );

  console.log("Cadangan OpenAPI", backup);

  // Menyimpan dokumentasi terbaru
  const tmp = file + "." + process.pid + ".tmp";

  fs.writeFileSync(
    tmp,
    JSON.stringify(spec, null, 2) + "\n",
    { flag: "wx" }
  );

  fs.renameSync(tmp, file);

  console.log(
    "OpenAPI diperbarui. Contoh layanan",
    layanan.length
  );
}