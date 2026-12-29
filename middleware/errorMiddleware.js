"use strict";

const {
    ValidationError,
    UniqueConstraintError,
    ForeignKeyConstraintError
} = require("sequelize");

// Hanya pesan yang sengaja dibuat aplikasi yang boleh dikirim ke client.
class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

function sendResponse(res, status, message, data = null) {
    return res.status(status).json({
        success: status >= 200 && status < 300,
        message,
        data
    });
}

function notFound(req, res) {
    return sendResponse(res, 404, "Endpoint tidak ditemukan");
}

// Express mengenali middleware error dari keempat parameter ini.
function errorMiddleware(error, req, res, next) {
    if (res.headersSent) return next(error);

    const fail = (status, message) => sendResponse(res, status, message);
    if (error instanceof ApiError) return fail(error.status, error.message);

    if (error.type === "entity.parse.failed") {
        return fail(400, "Format JSON tidak valid");
    }
    if (error.type === "entity.too.large") {
        return fail(413, "Ukuran request terlalu besar");
    }
    if (error.status === 415) return fail(415, "Format request tidak didukung");
    if (error instanceof URIError) return fail(400, "Alamat request tidak valid");

    const dbError = error.original || error.parent || {};
    const code = dbError.code;

    // PostgreSQL menolak slot yang bertabrakan melalui EXCLUDE dan UNIQUE.
    if (code === "23P01" || dbError.constraint === "unique_jadwal_tersedia") {
        return fail(409, "Jadwal bertabrakan dengan slot lain");
    }
    if (dbError.constraint === "unique_booking_jadwal_non_batal") {
        return fail(409, "Slot sudah dipesan");
    }
    if (error instanceof UniqueConstraintError || code === "23505") {
        return fail(409, "Data sudah tersedia atau baru saja berubah");
    }
    if (error instanceof ForeignKeyConstraintError || code === "23503") {
        return fail(409, "Data masih digunakan atau data terkait sudah berubah");
    }
    if (["40P01", "40001", "55P03"].includes(code)) {
        return fail(409, "Data sedang diperbarui. Muat ulang dan coba lagi");
    }
    if (error instanceof ValidationError) {
        return fail(400, error.errors[0]?.message || "Data tidak valid");
    }
    if (["23514", "23502", "22001", "22003", "22007", "22008", "22P02"].includes(code)) {
        return fail(400, "Nilai tidak sesuai dengan ketentuan data");
    }
    if (error.name?.startsWith("SequelizeConnection")) {
        return fail(503, "Koneksi database belum tersedia");
    }

    console.error("API error", req.method, error.name, code || "");
    return fail(500, "Terjadi kesalahan pada server");
}

module.exports = { ApiError, sendResponse, notFound, errorMiddleware };