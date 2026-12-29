"use strict";

const {
    Op,
    UniqueConstraintError,
    ValidationError,
    ForeignKeyConstraintError
} = require("sequelize");

const {
    Kategori,
    Layanan
} = require("../models");

// Format response JSON
function sendResponse(res, statusCode, message, data = null) {
    return res.status(statusCode).json({
        success: statusCode >= 200 && statusCode < 300,
        message,
        data
    });
}

// Penanganan error
function handleError(res, error) {
    if (error instanceof UniqueConstraintError) {
        return sendResponse(
            res,
            409,
            "Nama kategori sudah tersedia"
        );
    }

    if (error instanceof ForeignKeyConstraintError) {
        return sendResponse(
            res,
            409,
            "Kategori masih digunakan oleh layanan"
        );
    }

    if (error instanceof ValidationError) {
        return sendResponse(
            res,
            400,
            error.errors[0]?.message ||
                "Data kategori tidak valid"
        );
    }

    console.error(
        "Kategori controller error:",
        error.name
    );

    return sendResponse(
        res,
        500,
        "Terjadi kesalahan pada server"
    );
}

// Validasi ID kategori
function validId(value) {
    return (
        typeof value === "string" &&
        /^[1-9][0-9]*$/.test(value) &&
        Number(value) <= 2147483647
    );
}

// Validasi dan normalisasi data kategori
function validateKategori(data) {
    const {
        nama_kategori,
        deskripsi
    } = data || {};

    // Validasi nama kategori
    if (
        typeof nama_kategori !== "string" ||
        nama_kategori.trim() === ""
    ) {
        return {
            error: "Nama kategori wajib diisi"
        };
    }

    const namaKategori = nama_kategori.trim();

    // Validasi panjang nama kategori
    if (Array.from(namaKategori).length > 100) {
        return {
            error: "Nama kategori maksimal 100 karakter"
        };
    }

    // Validasi karakter nama kategori
    if (namaKategori.includes("\0")) {
        return {
            error: "Nama kategori mengandung karakter tidak valid"
        };
    }

    const kategoriData = {
        nama_kategori: namaKategori
    };

    // Validasi deskripsi kategori
    if (deskripsi !== undefined) {
        if (
            deskripsi !== null &&
            typeof deskripsi !== "string"
        ) {
            return {
                error: "Deskripsi harus berupa teks"
            };
        }

        if (
            typeof deskripsi === "string" &&
            deskripsi.includes("\0")
        ) {
            return {
                error: "Deskripsi mengandung karakter tidak valid"
            };
        }

        kategoriData.deskripsi =
            typeof deskripsi === "string"
                ? deskripsi.trim() || null
                : null;
    }

    return {
        data: kategoriData
    };
}

// CREATE - Menambahkan kategori layanan
async function create(req, res) {
    try {
        const validation = validateKategori(req.body);

        if (validation.error) {
            return sendResponse(
                res,
                400,
                validation.error
            );
        }

        const kategoriData = validation.data;

        // Memeriksa nama kategori yang sudah tersedia
        const existingKategori = await Kategori.findOne({
            where: {
                nama_kategori: kategoriData.nama_kategori
            },
            attributes: ["id_kategori"]
        });

        if (existingKategori) {
            return sendResponse(
                res,
                409,
                "Nama kategori sudah tersedia"
            );
        }

        // Menyimpan kategori baru
        const kategori = await Kategori.create(
            kategoriData
        );

        return sendResponse(
            res,
            201,
            "Kategori layanan berhasil ditambahkan",
            kategori
        );

    } catch (error) {
        return handleError(res, error);
    }
}

// READ dan SEARCH - Menampilkan dan mencari kategori
async function getAll(req, res) {
    try {
        const { keyword } = req.query;

        const where = {};

        // Pencarian kategori berdasarkan nama
        if (keyword !== undefined) {
            if (
                typeof keyword !== "string" ||
                keyword.trim() === "" ||
                keyword.includes("\0")
            ) {
                return sendResponse(
                    res,
                    400,
                    "Kata kunci tidak valid"
                );
            }

            const search = keyword.trim().replace(
                /[\\%_]/g,
                "\\$&"
            );

            where.nama_kategori = {
                [Op.iLike]: `%${search}%`
            };
        }

        // Mengambil seluruh data kategori
        const kategori = await Kategori.findAll({
            where,
            attributes: [
                "id_kategori",
                "nama_kategori",
                "deskripsi"
            ],
            order: [
                ["nama_kategori", "ASC"]
            ]
        });

        return sendResponse(
            res,
            200,
            keyword
                ? "Pencarian kategori berhasil"
                : "Data kategori berhasil diambil",
            kategori
        );

    } catch (error) {
        return handleError(res, error);
    }
}

// DETAIL - Menampilkan detail kategori
async function getById(req, res) {
    try {
        const { id } = req.params;

        // Validasi ID kategori
        if (!validId(id)) {
            return sendResponse(
                res,
                400,
                "ID kategori tidak valid"
            );
        }

        // Mengambil kategori beserta layanan terkait
        const kategori = await Kategori.findByPk(
            Number(id),
            {
                attributes: [
                    "id_kategori",
                    "nama_kategori",
                    "deskripsi"
                ],

                include: [
                    {
                        model: Layanan,
                        as: "layanan",
                        attributes: [
                            "id_layanan",
                            "id_kategori",
                            "nama_layanan",
                            "deskripsi",
                            "harga",
                            "durasi_menit"
                        ],
                        required: false
                    }
                ],

                order: [
                    [
                        {
                            model: Layanan,
                            as: "layanan"
                        },
                        "nama_layanan",
                        "ASC"
                    ]
                ]
            }
        );

        // Memeriksa keberadaan kategori
        if (!kategori) {
            return sendResponse(
                res,
                404,
                "Kategori tidak ditemukan"
            );
        }

        return sendResponse(
            res,
            200,
            "Detail kategori berhasil diambil",
            kategori
        );

    } catch (error) {
        return handleError(res, error);
    }
}

// UPDATE - Memperbarui kategori layanan
async function update(req, res) {
    try {
        const { id } = req.params;

        // Validasi ID kategori
        if (!validId(id)) {
            return sendResponse(
                res,
                400,
                "ID kategori tidak valid"
            );
        }

        // Validasi data input
        const validation = validateKategori(req.body);

        if (validation.error) {
            return sendResponse(
                res,
                400,
                validation.error
            );
        }

        const kategoriData = validation.data;

        // Memeriksa keberadaan kategori
        const kategori = await Kategori.findByPk(
            Number(id)
        );

        if (!kategori) {
            return sendResponse(
                res,
                404,
                "Kategori tidak ditemukan"
            );
        }

        // Memeriksa duplikasi nama kategori lain
        const existingKategori = await Kategori.findOne({
            where: {
                nama_kategori: kategoriData.nama_kategori,

                id_kategori: {
                    [Op.ne]: Number(id)
                }
            },
            attributes: ["id_kategori"]
        });

        if (existingKategori) {
            return sendResponse(
                res,
                409,
                "Nama kategori sudah digunakan"
            );
        }

        // Memperbarui data kategori
        const [affectedRows, updatedKategori] =
            await Kategori.update(
                kategoriData,
                {
                    where: {
                        id_kategori: Number(id)
                    },
                    returning: true
                }
            );

        if (affectedRows !== 1) {
            return sendResponse(
                res,
                404,
                "Kategori tidak ditemukan"
            );
        }

        return sendResponse(
            res,
            200,
            "Kategori layanan berhasil diperbarui",
            updatedKategori[0]
        );

    } catch (error) {
        return handleError(res, error);
    }
}

// DELETE - Menghapus kategori layanan
async function remove(req, res) {
    try {
        const { id } = req.params;

        // Validasi ID kategori
        if (!validId(id)) {
            return sendResponse(
                res,
                400,
                "ID kategori tidak valid"
            );
        }

        // Memeriksa keberadaan kategori
        const kategori = await Kategori.findByPk(
            Number(id)
        );

        if (!kategori) {
            return sendResponse(
                res,
                404,
                "Kategori tidak ditemukan"
            );
        }

        // Memeriksa relasi kategori dengan layanan
        const layanan = await Layanan.findOne({
            where: {
                id_kategori: Number(id)
            },
            attributes: ["id_layanan"]
        });

        if (layanan) {
            return sendResponse(
                res,
                409,
                "Kategori tidak dapat dihapus karena masih digunakan oleh layanan"
            );
        }

        // Menghapus kategori
        const deletedRows = await Kategori.destroy({
            where: {
                id_kategori: Number(id)
            }
        });

        if (deletedRows !== 1) {
            return sendResponse(
                res,
                404,
                "Kategori tidak ditemukan"
            );
        }

        return sendResponse(
            res,
            200,
            "Kategori layanan berhasil dihapus"
        );

    } catch (error) {
        return handleError(res, error);
    }
}

module.exports = {
    create,
    getAll,
    getById,
    update,
    remove
};