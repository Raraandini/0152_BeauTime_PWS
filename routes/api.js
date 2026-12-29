"use strict";

const router = require("express").Router();
const { connectDatabase } = require("../models");
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const {
    validateId, validateLayanan, validateJadwal,
    validateBooking, validateStatusBooking
} = require("../middleware/validationMiddleware");
const { sendResponse } = require("../middleware/errorMiddleware");

const account = require("../controller/authController");
const user = require("../controller/userController");
const kategori = require("../controller/kategoriController");
const layanan = require("../controller/layananController");
const jadwal = require("../controller/jadwalController");
const booking = require("../controller/bookingController");

const admin = role("admin");
const pelanggan = role("pelanggan");
const keduaPeran = role(["admin", "pelanggan"]);

// Semua path di bawah dipasang sekali pada /api oleh index.js.
router.get("/health", async (req, res) => {
    try {
        await connectDatabase();
        return sendResponse(res, 200, "BeauTime API berjalan dengan baik", {
            application: "BeauTime API",
            version: "1.0.0",
            database: "connected",
            status: "online"
        });
    } catch (error) {
        console.error("Koneksi PostgreSQL gagal", error.name);
        return sendResponse(res, 503, "Layanan belum tersedia");
    }
});

// Autentikasi dan profil. Refresh dan logout menerima refresh_token di body.
router.post("/auth/register", account.register);
router.post("/auth/login", account.login);
router.post("/auth/refresh", account.refreshToken);
router.post("/auth/logout", account.logout);
router.get("/auth/me", auth, keduaPeran, account.me);
router.put("/auth/me", auth, keduaPeran, user.updateProfile);
router.put("/auth/password", auth, keduaPeran, user.changePassword);

// Pelanggan
router.post("/pelanggan", auth, admin, user.create);
router.get("/pelanggan", auth, admin, user.getAll);
router.get("/pelanggan/:id", auth, admin, user.getById);
router.put("/pelanggan/:id", auth, admin, user.update);
router.delete("/pelanggan/:id", auth, admin, user.remove);

// Kategori
router.post("/kategori", auth, admin, kategori.create);
router.get("/kategori", auth, keduaPeran, kategori.getAll);
router.get("/kategori/:id", auth, keduaPeran, kategori.getById);
router.put("/kategori/:id", auth, admin, kategori.update);
router.delete("/kategori/:id", auth, admin, kategori.remove);

// Layanan
router.post("/layanan", auth, admin, validateLayanan, layanan.create);
router.get("/layanan", auth, keduaPeran, layanan.getAll);
router.get("/layanan/:id", auth, keduaPeran, validateId, layanan.getById);
router.put("/layanan/:id", auth, admin, validateId, validateLayanan, layanan.update);
router.delete("/layanan/:id", auth, admin, validateId, layanan.remove);

// Jadwal
router.post("/jadwal", auth, admin, validateJadwal, jadwal.create);
router.get("/jadwal", auth, keduaPeran, jadwal.getAll);
router.get("/jadwal/:id", auth, keduaPeran, validateId, jadwal.getById);
router.put("/jadwal/:id", auth, admin, validateId, validateJadwal, jadwal.update);
router.delete("/jadwal/:id", auth, admin, validateId, jadwal.remove);

// Booking
router.post("/booking", auth, pelanggan, validateBooking, booking.create);
router.get("/booking", auth, keduaPeran, booking.getAll);
router.get("/booking/:id", auth, keduaPeran, validateId, booking.getById);
router.put("/booking/:id", auth, admin, validateId, validateStatusBooking, booking.update);
router.delete("/booking/:id", auth, pelanggan, validateId, booking.remove);

module.exports = router;