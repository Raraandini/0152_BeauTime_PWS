"use strict";

const { Op, QueryTypes } = require("sequelize");
const { sequelize, Jadwal, Booking } = require("../models");
const { availability, dateOnly } = require("../middleware/validationMiddleware");
const { ApiError, sendResponse } = require("../middleware/errorMiddleware");

// Tanggal dan jam operasional salon selalu mengikuti WIB.
function validateRange(slot) {
    if (slot.jam_selesai <= slot.jam_mulai) {
        throw new ApiError(400, "Jam selesai harus setelah jam mulai");
    }
    const start = Date.parse(slot.tanggal + "T" + slot.jam_mulai + "+07:00");
    if (!Number.isFinite(start) || start <= Date.now()) {
        throw new ApiError(400, "Jadwal harus berada di waktu mendatang");
    }
}

async function findLocked(id, transaction) {
    const slot = await Jadwal.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE
    });
    if (!slot) throw new ApiError(404, "Jadwal tidak ditemukan");
    return slot;
}

async function hasBooking(id, includeCancelled, transaction) {
    const where = { id_jadwal: id };
    if (!includeCancelled) where.status_booking = { [Op.ne]: "Dibatalkan" };
    return Boolean(await Booking.findOne({
        where,
        attributes: ["id_booking"],
        transaction
    }));
}

// PostgreSQL juga menolak bentrok melalui constraint exclude_jadwal_bentrok.
async function checkOverlap(slot, id, transaction) {
    const where = {
        tanggal: slot.tanggal,
        jam_mulai: { [Op.lt]: slot.jam_selesai },
        jam_selesai: { [Op.gt]: slot.jam_mulai }
    };
    if (id !== null) where.id_jadwal = { [Op.ne]: id };
    const existing = await Jadwal.findOne({
        where,
        attributes: ["id_jadwal"],
        transaction
    });
    if (existing) throw new ApiError(409, "Jadwal bertabrakan dengan slot lain");
}

// Satu query untuk membaca jadwal dan menghitung ketersediaan aktual.
// Semua nilai dari request dikirim sebagai parameter terikat.
async function readSlots(req, id = null) {
    const customer = req.user.role === "pelanggan";
    const date = id === null && req.query.tanggal !== undefined
        ? dateOnly(req.query.tanggal)
        : null;
    const onlyAvailable = id === null && req.query.tersedia_saja !== undefined
        ? availability(req.query.tersedia_saja)
        : false;

    return sequelize.query(`
        WITH slots AS (
            SELECT j.*,
                (j.tanggal + j.jam_mulai) >
                    (statement_timestamp() AT TIME ZONE 'Asia/Jakarta') AS mendatang,
                NOT EXISTS (
                    SELECT 1 FROM booking_reservasi b
                    WHERE b.id_jadwal = j.id_jadwal
                      AND b.status_booking <> 'Dibatalkan'
                ) AS kosong
            FROM jadwal_tersedia j
            WHERE (CAST($id AS integer) IS NULL OR j.id_jadwal = CAST($id AS integer))
              AND (CAST($date AS date) IS NULL OR j.tanggal = CAST($date AS date))
        )
        SELECT id_jadwal, to_char(tanggal, 'YYYY-MM-DD') AS tanggal,
               jam_mulai, jam_selesai, status_tersedia,
               (status_tersedia AND mendatang AND kosong) AS bisa_dipesan
        FROM slots
        WHERE (NOT CAST($customer AS boolean) OR mendatang)
          AND (NOT CAST($available AS boolean)
               OR (status_tersedia AND mendatang AND kosong))
        ORDER BY tanggal, jam_mulai, id_jadwal
    `, {
        bind: { id, date, customer, available: onlyAvailable || (customer && date !== null) },
        type: QueryTypes.SELECT
    });
}

async function getAll(req, res) {
    return sendResponse(res, 200, "Data jadwal berhasil diambil", await readSlots(req));
}

async function getById(req, res) {
    const [slot] = await readSlots(req, req.recordId);
    if (!slot) throw new ApiError(404, "Jadwal tidak ditemukan");
    return sendResponse(res, 200, "Detail jadwal berhasil diambil", slot);
}

async function create(req, res) {
    const result = await sequelize.transaction(async (transaction) => {
        validateRange(req.input);
        await checkOverlap(req.input, null, transaction);
        return Jadwal.create(req.input, { transaction });
    });
    return sendResponse(res, 201, "Jadwal berhasil ditambahkan", result);
}

async function update(req, res) {
    const result = await sequelize.transaction(async (transaction) => {
        const slot = await findLocked(req.recordId, transaction);
        const next = { ...slot.get({ plain: true }), ...req.input };
        const moved = ["tanggal", "jam_mulai", "jam_selesai"]
            .some((key) => next[key] !== slot[key]);

        // Waktu slot yang pernah dipesan harus tetap sama pada riwayat.
        if (await hasBooking(req.recordId, moved, transaction)) {
            throw new ApiError(409, "Perubahan bertentangan dengan riwayat atau reservasi aktif");
        }
        validateRange(next);
        await checkOverlap(next, req.recordId, transaction);
        return slot.update(req.input, { transaction });
    });
    return sendResponse(res, 200, "Jadwal berhasil diperbarui", result);
}

async function remove(req, res) {
    await sequelize.transaction(async (transaction) => {
        const slot = await findLocked(req.recordId, transaction);
        if (await hasBooking(req.recordId, true, transaction)) {
            throw new ApiError(409, "Jadwal memiliki riwayat reservasi dan tidak dapat dihapus");
        }
        await slot.destroy({ transaction });
    });
    return sendResponse(res, 200, "Jadwal berhasil dihapus");
}

module.exports = { create, getAll, getById, update, remove };