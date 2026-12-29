"use strict";

const { Op } = require("sequelize");
const { sequelize, Layanan, Kategori, Booking } = require("../models");
const { positiveInt, searchPattern } = require("../middleware/validationMiddleware");
const { ApiError, sendResponse } = require("../middleware/errorMiddleware");

const kategori = {
    model: Kategori,
    as: "kategori",
    attributes: ["id_kategori", "nama_kategori"],
    required: true
};

async function findDetail(id, transaction) {
    const layanan = await Layanan.findByPk(id, {
        include: [kategori],
        transaction
    });
    if (!layanan) throw new ApiError(404, "Layanan tidak ditemukan");
    return layanan;
}

async function checkKategori(id, transaction) {
    const parent = await Kategori.findByPk(id, {
        attributes: ["id_kategori"],
        transaction,
        lock: transaction.LOCK.KEY_SHARE
    });
    if (!parent) throw new ApiError(404, "Kategori tidak ditemukan");
}

// POST /api/layanan
async function create(req, res) {
    const layanan = await sequelize.transaction(async (transaction) => {
        await checkKategori(req.input.id_kategori, transaction);
        const row = await Layanan.create(req.input, { transaction });
        return findDetail(row.id_layanan, transaction);
    });
    return sendResponse(res, 201, "Layanan berhasil ditambahkan", layanan);
}

// GET /api/layanan?keyword=spa&id_kategori=1
async function getAll(req, res) {
    const { keyword, id_kategori } = req.query;
    const where = {};
    if (id_kategori !== undefined) {
        where.id_kategori = positiveInt(id_kategori, "ID kategori");
    }
    if (keyword !== undefined) {
        const pattern = searchPattern(keyword);
        where[Op.or] = [
            { nama_layanan: { [Op.iLike]: pattern } },
            { "$kategori.nama_kategori$": { [Op.iLike]: pattern } }
        ];
    }
    const daftar = await Layanan.findAll({
        where,
        include: [kategori],
        order: keyword === undefined
            ? [["id_layanan", "DESC"]]
            : [["nama_layanan", "ASC"], ["id_layanan", "ASC"]]
    });
    return sendResponse(res, 200, "Data layanan berhasil diambil", daftar);
}

// GET /api/layanan/:id
async function getById(req, res) {
    const layanan = await findDetail(req.recordId);
    return sendResponse(res, 200, "Detail layanan berhasil diambil", layanan);
}

// PUT /api/layanan/:id
async function update(req, res) {
    const layanan = await sequelize.transaction(async (transaction) => {
        await checkKategori(req.input.id_kategori, transaction);
        const row = await Layanan.findByPk(req.recordId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!row) throw new ApiError(404, "Layanan tidak ditemukan");
        await row.update(req.input, { transaction });
        return findDetail(row.id_layanan, transaction);
    });
    return sendResponse(res, 200, "Layanan berhasil diperbarui", layanan);
}

// DELETE /api/layanan/:id
async function remove(req, res) {
    await sequelize.transaction(async (transaction) => {
        const row = await Layanan.findByPk(req.recordId, {
            transaction,
            lock: transaction.LOCK.UPDATE
        });
        if (!row) throw new ApiError(404, "Layanan tidak ditemukan");

        // Riwayat yang sudah dibatalkan juga harus tetap bisa dibaca.
        const riwayat = await Booking.findOne({
            where: { id_layanan: req.recordId },
            attributes: ["id_booking"],
            transaction
        });
        if (riwayat) {
            throw new ApiError(409, "Layanan masih memiliki riwayat reservasi");
        }
        await row.destroy({ transaction });
    });
    return sendResponse(res, 200, "Layanan berhasil dihapus");
}

module.exports = { create, getAll, getById, update, remove };