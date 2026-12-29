"use strict";

const { ApiError } = require("./errorMiddleware");

// Semua ID mengacu pada INTEGER PostgreSQL yang bernilai positif.
function positiveInt(value, label = "ID") {
    if (
        !["string", "number"].includes(typeof value) ||
        !/^[1-9][0-9]*$/.test(String(value)) ||
        Number(value) > 2147483647
    ) {
        throw new ApiError(400, label + " harus berupa bilangan bulat positif");
    }
    return Number(value);
}

function text(value, label, maxLength) {
    if (typeof value !== "string" || !value.trim() || value.includes("\0")) {
        throw new ApiError(400, label + " wajib berupa teks yang valid");
    }
    const cleaned = value.trim();
    if (maxLength && Array.from(cleaned).length > maxLength) {
        throw new ApiError(400, label + " maksimal " + maxLength + " karakter");
    }
    return cleaned;
}

// Garis bawah dan persen pada kata kunci dicari sebagai teks biasa.
function searchPattern(value) {
    const keyword = text(value, "Kata kunci", 100);
    return "%" + keyword.replace(/[\\%_]/g, "\\$&") + "%";
}

function dateOnly(value) {
    if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) {
        throw new ApiError(400, "Gunakan format tanggal YYYY-MM-DD");
    }
    const date = new Date(value + "T00:00:00Z");
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        throw new ApiError(400, "Tanggal tidak valid");
    }
    return value;
}

function timeOnly(value) {
    if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(value)) {
        throw new ApiError(400, "Gunakan format jam HH:MM:SS");
    }
    return value;
}

function availability(value) {
    if ([true, 1, "1", "true"].includes(value)) return true;
    if ([false, 0, "0", "false"].includes(value)) return false;
    throw new ApiError(400, "Ketersediaan harus bernilai true, false, 1, atau 0");
}

function validateId(req, res, next) {
    req.recordId = positiveInt(req.params.id);
    next();
}

function validateLayanan(req, res, next) {
    const body = req.body || {};
    const nama = text(body.nama_layanan, "Nama layanan", 100);
    const deskripsi = text(body.deskripsi, "Deskripsi");
    if (Buffer.byteLength(deskripsi, "utf8") > 65535) {
        throw new ApiError(400, "Deskripsi layanan terlalu panjang");
    }
    if (!["number", "string"].includes(typeof body.harga)) {
        throw new ApiError(400, "Harga harus berupa angka");
    }
    const harga = String(body.harga).trim();
    if (
        !/^\d{1,8}(?:\.\d{1,2})?$/.test(harga) ||
        Number(harga) <= 0
    ) {
        throw new ApiError(400, "Harga harus positif, maksimal 99999999.99 dan dua desimal");
    }
    req.input = {
        id_kategori: positiveInt(body.id_kategori, "ID kategori"),
        nama_layanan: nama,
        deskripsi,
        harga,
        durasi_menit: positiveInt(body.durasi_menit, "Durasi layanan")
    };
    next();
}

function validateJadwal(req, res, next) {
    const body = req.body || {};
    const input = {};
    const create = req.method === "POST";
    if (create || body.tanggal !== undefined) input.tanggal = dateOnly(body.tanggal);
    if (create || body.jam_mulai !== undefined) input.jam_mulai = timeOnly(body.jam_mulai);
    if (create || body.jam_selesai !== undefined) input.jam_selesai = timeOnly(body.jam_selesai);
    if (body.status_tersedia !== undefined) {
        input.status_tersedia = availability(body.status_tersedia);
    }
    if (Object.keys(input).length === 0) {
        throw new ApiError(400, "Isi data jadwal yang akan diubah");
    }
    req.input = input;
    next();
}

function validateBooking(req, res, next) {
    const body = req.body || {};
    // Identitas pelanggan dan nomor antrean selalu ditentukan server.
    req.input = {
        id_layanan: positiveInt(body.id_layanan, "ID layanan"),
        id_jadwal: positiveInt(body.id_jadwal, "ID jadwal")
    };
    next();
}

function validateStatusBooking(req, res, next) {
    const status = req.body?.status_booking;
    if (!["Diproses", "Selesai"].includes(status)) {
        throw new ApiError(400, "Status harus Diproses atau Selesai");
    }
    req.input = { status_booking: status };
    next();
}

module.exports = {
    positiveInt, searchPattern, dateOnly, availability,
    validateId, validateLayanan, validateJadwal, validateBooking, validateStatusBooking
};