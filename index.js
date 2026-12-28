const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Cek apakah server API bisa menerima dan membalas request.
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Server BeauTime PWS aktif",
        data: { status: "ok" }
    });
});

// Letakkan semua route baru di atas penanganan 404 ini.
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Endpoint tidak ditemukan",
        data: null
    });
});

// Jalankan server saat file ini dieksekusi langsung di komputer lokal.
if (require.main === module && !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`BeauTime PWS aktif di http://localhost:${PORT}/api/health`);
    });
}

module.exports = app;