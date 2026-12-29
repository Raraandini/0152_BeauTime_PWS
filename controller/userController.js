"use strict";

const bcrypt = require("bcrypt");
const { Op } = require("sequelize");

const {
    sequelize,
    User,
    Booking
} = require("../models");

const {
    positiveInt,
    searchPattern
} = require("../middleware/validationMiddleware");

const {
    ApiError,
    sendResponse
} = require("../middleware/errorMiddleware");

const SALT_ROUNDS = 12;

const PUBLIC_FIELDS = [
    "id_user",
    "nama",
    "email",
    "no_hp",
    "role"
];

// Menampilkan data pengguna tanpa password dan refresh token
function publicUser(user) {
    const {
        id_user,
        nama,
        email,
        no_hp,
        role
    } = user;

    return {
        id_user,
        nama,
        email,
        no_hp,
        role
    };
}

// Validasi data profil pengguna
function validateProfile(body) {
    const {
        nama,
        email,
        no_hp
    } = body || {};

    if (
        [nama, email, no_hp].some(
            (value) =>
                typeof value !== "string" ||
                !value.trim() ||
                value.includes("\0")
        )
    ) {
        throw new ApiError(
            400,
            "Nama, email, dan nomor HP wajib diisi dengan teks"
        );
    }

    const name = nama.trim();
    const address = email.trim().toLowerCase();
    const phone = no_hp.trim();

    if (Array.from(name).length > 100) {
        throw new ApiError(
            400,
            "Nama maksimal 100 karakter"
        );
    }

    if (
        Array.from(address).length > 100 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)
    ) {
        throw new ApiError(
            400,
            "Email tidak valid atau melebihi 100 karakter"
        );
    }

    if (!/^\+?[0-9]{10,15}$/.test(phone)) {
        throw new ApiError(
            400,
            "Nomor HP harus terdiri dari 10 sampai 15 digit"
        );
    }

    return {
        nama: name,
        email: address,
        no_hp: phone
    };
}

// Validasi password
function validatePassword(password, minimum = 6) {
    if (
        typeof password !== "string" ||
        password.includes("\0") ||
        Array.from(password).length < minimum ||
        !password.trim() ||
        Buffer.byteLength(password, "utf8") > 72
    ) {
        throw new ApiError(
            400,
            "Password minimal " + minimum +
            " karakter dan maksimal 72 byte"
        );
    }
}

// Memeriksa email yang sudah terdaftar
async function checkEmail(email, exceptId, transaction) {
    const where = {
        [Op.and]: [
            sequelize.where(
                sequelize.fn(
                    "lower",
                    sequelize.col("email")
                ),
                email
            )
        ]
    };

    if (exceptId !== undefined) {
        where.id_user = {
            [Op.ne]: exceptId
        };
    }

    const existing = await User.findOne({
        attributes: ["id_user"],
        where,
        transaction
    });

    if (existing) {
        throw new ApiError(
            409,
            "Email sudah digunakan"
        );
    }
}

// Memastikan pengguna memiliki hak akses admin
function requireAdmin(req) {
    if (req.user?.role !== "admin") {
        throw new ApiError(
            403,
            "Hanya admin yang dapat mengelola pelanggan"
        );
    }
}

// Mencari akun berdasarkan ID
async function findAccount(
    id,
    customerOnly,
    transaction
) {
    const account = await User.findByPk(id, {
        attributes: PUBLIC_FIELDS,
        transaction,
        lock: transaction
            ? transaction.LOCK.UPDATE
            : undefined
    });

    if (!account) {
        throw new ApiError(
            404,
            "Pengguna tidak ditemukan"
        );
    }

    if (
        customerOnly &&
        account.role !== "pelanggan"
    ) {
        throw new ApiError(
            403,
            "Akun admin tidak dapat dikelola melalui menu pelanggan"
        );
    }

    return account;
}

// CREATE PELANGGAN
// POST /api/pelanggan
async function create(req, res) {
    requireAdmin(req);

    const profile = validateProfile(req.body);
    const { password } = req.body;

    validatePassword(password);

    await checkEmail(profile.email);

    const account = await User.create({
        ...profile,
        password_hash: await bcrypt.hash(
            password,
            SALT_ROUNDS
        ),
        role: "pelanggan",
        refresh_token: null
    });

    return sendResponse(
        res,
        201,
        "Pelanggan berhasil ditambahkan",
        publicUser(account)
    );
}

// READ DAN SEARCH PELANGGAN
// GET /api/pelanggan
// GET /api/pelanggan?keyword=rani
async function getAll(req, res) {
    requireAdmin(req);

    const where = {
        role: "pelanggan"
    };

    if (req.query.keyword !== undefined) {
        const pattern = searchPattern(
            req.query.keyword
        );

        where[Op.or] = [
            {
                nama: {
                    [Op.iLike]: pattern
                }
            },
            {
                email: {
                    [Op.iLike]: pattern
                }
            },
            {
                no_hp: {
                    [Op.iLike]: pattern
                }
            }
        ];
    }

    const customers = await User.findAll({
        attributes: PUBLIC_FIELDS,
        where,
        order: [
            ["nama", "ASC"],
            ["id_user", "ASC"]
        ]
    });

    return sendResponse(
        res,
        200,
        "Data pelanggan berhasil diambil",
        customers.map(publicUser)
    );
}

// DETAIL PELANGGAN
// GET /api/pelanggan/:id
async function getById(req, res) {
    requireAdmin(req);

    const id = positiveInt(
        req.params.id,
        "ID pelanggan"
    );

    const account = await findAccount(
        id,
        true
    );

    return sendResponse(
        res,
        200,
        "Detail pelanggan berhasil diambil",
        publicUser(account)
    );
}

// Menyimpan perubahan data profil
async function saveProfile(
    id,
    body,
    customerOnly
) {
    const profile = validateProfile(body);

    return sequelize.transaction(
        async (transaction) => {
            const account = await findAccount(
                id,
                customerOnly,
                transaction
            );

            await checkEmail(
                profile.email,
                id,
                transaction
            );

            await account.update(
                profile,
                { transaction }
            );

            return publicUser(account);
        }
    );
}

// UPDATE PELANGGAN
// PUT /api/pelanggan/:id
async function update(req, res) {
    requireAdmin(req);

    const id = positiveInt(
        req.params.id,
        "ID pelanggan"
    );

    const data = await saveProfile(
        id,
        req.body,
        true
    );

    return sendResponse(
        res,
        200,
        "Data pelanggan berhasil diperbarui",
        data
    );
}

// DELETE PELANGGAN
// DELETE /api/pelanggan/:id
async function remove(req, res) {
    requireAdmin(req);

    const id = positiveInt(
        req.params.id,
        "ID pelanggan"
    );

    await sequelize.transaction(
        async (transaction) => {
            const account = await findAccount(
                id,
                true,
                transaction
            );

            // Memeriksa riwayat reservasi pelanggan
            const history = await Booking.findOne({
                where: {
                    id_user: id
                },
                attributes: ["id_booking"],
                transaction
            });

            if (history) {
                throw new ApiError(
                    409,
                    "Pelanggan memiliki riwayat reservasi dan tidak bisa dihapus"
                );
            }

            await account.destroy({
                transaction
            });
        }
    );

    return sendResponse(
        res,
        200,
        "Pelanggan berhasil dihapus"
    );
}

// UPDATE PROFIL SENDIRI
// PUT /api/auth/me
async function updateProfile(req, res) {
    const id = positiveInt(
        req.user.id_user,
        "ID pengguna"
    );

    const data = await saveProfile(
        id,
        req.body,
        false
    );

    return sendResponse(
        res,
        200,
        "Profil berhasil diperbarui",
        data
    );
}

// GANTI PASSWORD
// PUT /api/auth/password
async function changePassword(req, res) {
    const id = positiveInt(
        req.user.id_user,
        "ID pengguna"
    );

    const {
        password_lama,
        password_baru,
        konfirmasi_password
    } = req.body || {};

    validatePassword(password_lama, 1);
    validatePassword(password_baru);

    // Memeriksa konfirmasi password
    if (password_baru !== konfirmasi_password) {
        throw new ApiError(
            400,
            "Konfirmasi password tidak sesuai"
        );
    }

    // Mengambil password pengguna yang sedang login
    const account = await User.unscoped().findByPk(
        id,
        {
            attributes: [
                "id_user",
                "password_hash"
            ]
        }
    );

    if (!account) {
        throw new ApiError(
            404,
            "Pengguna tidak ditemukan"
        );
    }

    const hash = account.password_hash;

    // Memeriksa password lama
    const validPassword = await bcrypt.compare(
        password_lama,
        hash
    );

    if (!validPassword) {
        throw new ApiError(
            401,
            "Password lama salah"
        );
    }

    // Password baru harus berbeda dengan password lama
    const samePassword = await bcrypt.compare(
        password_baru,
        hash
    );

    if (samePassword) {
        throw new ApiError(
            400,
            "Password baru harus berbeda dari password lama"
        );
    }

    // Membuat hash password baru
    const newPasswordHash = await bcrypt.hash(
        password_baru,
        SALT_ROUNDS
    );

    // Memperbarui password dan mencabut refresh token
    const [changed] = await User.update(
        {
            password_hash: newPasswordHash,
            refresh_token: null
        },
        {
            where: {
                id_user: id,
                password_hash: hash
            }
        }
    );

    if (changed !== 1) {
        throw new ApiError(
            409,
            "Password sudah berubah, silakan login kembali"
        );
    }

    return sendResponse(
        res,
        200,
        "Password berhasil diubah, silakan login kembali"
    );
}

// Mengekspor seluruh fungsi controller
module.exports = {
    create,
    getAll,
    getById,
    update,
    remove,
    updateProfile,
    changePassword
};