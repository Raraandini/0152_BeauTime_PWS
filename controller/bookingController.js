"use strict";

const { Op, QueryTypes } = require("sequelize");
const { sequelize, User, Booking, Jadwal, Layanan } = require("../models");
const { searchPattern } = require("../middleware/validationMiddleware");
const { ApiError, sendResponse } = require("../middleware/errorMiddleware");

function seconds(time) {
    const [hours, minutes, secs] = time.split(":").map(Number);
    return hours * 3600 + minutes * 60 + secs;
}

function isFuture(slot) {
    return Date.parse(slot.tanggal + "T" + slot.jam_mulai + "+07:00") > Date.now();
}

async function lockSlot(id, transaction) {
    const slot = await Jadwal.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE
    });
    if (!slot) throw new ApiError(404, "Jadwal tidak ditemukan");
    return slot;
}

// Nomor BT-YYYYMMDD-NNN mengikuti tanggal layanan, termasuk riwayat pembatalan.
// Kunci transaksi per tanggal melindungi pemesanan dua slot berbeda pada hari yang sama.
async function nextQueueNumber(date, transaction) {
    const day = date.replace(/-/g, "");
    await sequelize.query(
        "SELECT pg_advisory_xact_lock(152, CAST($day AS integer))",
        { bind: { day }, type: QueryTypes.SELECT, transaction }
    );
    const [row] = await sequelize.query(`
        SELECT COALESCE(MAX(CAST(split_part(nomor_antrean, '-', 3) AS numeric)), 0) + 1 AS berikutnya
        FROM booking_reservasi
        WHERE nomor_antrean ~ $pattern
    `, {
        bind: { pattern: "^BT-" + day + "-[0-9]+$" },
        type: QueryTypes.SELECT,
        transaction
    });
    return "BT-" + day + "-" + String(row.berikutnya).padStart(3, "0");
}

function includeDetails(detail) {
    return [
        {
            model: User, as: "user", required: true,
            attributes: detail ? ["nama", "no_hp"] : ["nama"]
        },
        {
            model: Layanan, as: "layanan", required: true,
            attributes: detail
                ? ["nama_layanan", "harga", "durasi_menit", "deskripsi"]
                : ["nama_layanan", "harga", "durasi_menit"]
        },
        {
            model: Jadwal, as: "jadwal", required: true,
            attributes: ["tanggal", "jam_mulai", "jam_selesai"]
        }
    ];
}

// Bentuk respons mengikuti API reservasi PAM. Data akun sensitif tidak ikut dikirim.
function formatBooking(row, detail = false) {
    const data = {
        id_booking: row.id_booking,
        id_user: row.id_user,
        nama_pelanggan: row.user.nama,
        id_layanan: row.id_layanan,
        nama_layanan: row.layanan.nama_layanan,
        harga: Number(row.layanan.harga),
        durasi_menit: row.layanan.durasi_menit,
        id_jadwal: row.id_jadwal,
        tanggal: row.jadwal.tanggal,
        jam_mulai: row.jadwal.jam_mulai,
        jam_selesai: row.jadwal.jam_selesai,
        nomor_antrean: row.nomor_antrean,
        status_booking: row.status_booking,
        created_at: row.created_at
    };
    if (detail) {
        data.no_hp = row.user.no_hp;
        data.deskripsi = row.layanan.deskripsi;
    }
    return data;
}

function visibleTo(user) {
    return user.role === "admin" ? {} : { id_user: user.id_user };
}

async function create(req, res) {
    const { id_layanan, id_jadwal } = req.input;
    const data = await sequelize.transaction(async (transaction) => {
        const slot = await lockSlot(id_jadwal, transaction);
        if (!slot.status_tersedia || !isFuture(slot)) {
            throw new ApiError(409, "Jadwal sudah dimulai atau tidak tersedia");
        }

        const booked = await Booking.findOne({
            where: { id_jadwal, status_booking: { [Op.ne]: "Dibatalkan" } },
            attributes: ["id_booking"],
            transaction
        });
        if (booked) throw new ApiError(409, "Jadwal sudah dipesan");

        const layanan = await Layanan.findByPk(id_layanan, {
            transaction,
            lock: transaction.LOCK.SHARE
        });
        if (!layanan) throw new ApiError(404, "Layanan tidak ditemukan");

        const duration = seconds(slot.jam_selesai) - seconds(slot.jam_mulai);
        if (layanan.durasi_menit <= 0 || duration < layanan.durasi_menit * 60) {
            throw new ApiError(400, "Durasi jadwal tidak mencukupi untuk layanan");
        }

        const nomor = await nextQueueNumber(slot.tanggal, transaction);
        // Pastikan jam mulai masih di masa depan setelah menunggu kunci.
        if (!isFuture(slot)) throw new ApiError(409, "Jadwal sudah dimulai");

        await slot.update({ status_tersedia: false }, { transaction });
        const booking = await Booking.create({
            id_user: req.user.id_user,
            id_layanan,
            id_jadwal,
            nomor_antrean: nomor,
            status_booking: "Menunggu"
        }, { transaction });

        const saved = await Booking.findByPk(booking.id_booking, {
            include: includeDetails(false),
            transaction
        });
        return formatBooking(saved);
    });
    return sendResponse(res, 201, "Reservasi berhasil dibuat", data);
}

async function getAll(req, res) {
    const where = visibleTo(req.user);
    const { keyword } = req.query;
    if (keyword !== undefined) {
        const pattern = searchPattern(keyword);
        // PostgreSQL membutuhkan cast saat mencari teks pada kolom ENUM.
        where[Op.or] = [
            { nomor_antrean: { [Op.iLike]: pattern } },
            { "$user.nama$": { [Op.iLike]: pattern } },
            { "$layanan.nama_layanan$": { [Op.iLike]: pattern } },
            sequelize.where(
                sequelize.cast(sequelize.col("Booking.status_booking"), "text"),
                { [Op.iLike]: pattern }
            )
        ];
    }
    const results = await Booking.findAll({
        where,
        include: includeDetails(false),
        order: [["created_at", "DESC"], ["id_booking", "DESC"]]
    });
    return sendResponse(res, 200, "Data reservasi berhasil diambil",
        results.map((row) => formatBooking(row)));
}

async function getById(req, res) {
    const booking = await Booking.findOne({
        where: { ...visibleTo(req.user), id_booking: req.recordId },
        include: includeDetails(true)
    });
    if (!booking) throw new ApiError(404, "Reservasi tidak ditemukan");
    return sendResponse(res, 200, "Detail reservasi berhasil diambil", formatBooking(booking, true));
}

// Admin hanya dapat memajukan satu tahap dalam satu permintaan.
async function update(req, res) {
    const status = req.input.status_booking;
    const previous = status === "Diproses" ? "Menunggu" : "Diproses";
    const data = await sequelize.transaction(async (transaction) => {
        const booking = await Booking.findByPk(req.recordId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!booking) throw new ApiError(404, "Reservasi tidak ditemukan");
        if (booking.status_booking !== previous) {
            throw new ApiError(409, "Perubahan status reservasi tidak diperbolehkan");
        }
        await booking.update({ status_booking: status }, { transaction });
        return { id_booking: booking.id_booking, status_booking: status };
    });
    return sendResponse(res, 200, "Status reservasi berhasil diperbarui", data);
}

// DELETE berarti membatalkan reservasi sendiri. Baris riwayat tetap tersimpan.
async function remove(req, res) {
    const where = { id_booking: req.recordId, id_user: req.user.id_user };
    const data = await sequelize.transaction(async (transaction) => {
        const ref = await Booking.findOne({
            where, attributes: ["id_jadwal"], transaction
        });
        if (!ref) throw new ApiError(404, "Reservasi tidak ditemukan");

        // Urutan kunci sama dengan create. Periksa ulang status sesudah slot terkunci.
        const slot = await lockSlot(ref.id_jadwal, transaction);
        const booking = await Booking.findOne({
            where: { ...where, id_jadwal: ref.id_jadwal },
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!booking) throw new ApiError(404, "Reservasi tidak ditemukan");
        if (booking.status_booking !== "Menunggu" || !isFuture(slot)) {
            throw new ApiError(409, "Hanya reservasi Menunggu sebelum jam mulai yang bisa dibatalkan");
        }
        await booking.update({ status_booking: "Dibatalkan" }, { transaction });
        // Indeks unik pada migrasi ke-5 membatasi satu booking nonbatal per slot.
        await slot.update({ status_tersedia: true }, { transaction });
        return { id_booking: booking.id_booking, status_booking: "Dibatalkan" };
    });
    return sendResponse(res, 200, "Reservasi berhasil dibatalkan", data);
}

module.exports = { create, getAll, getById, update, remove };