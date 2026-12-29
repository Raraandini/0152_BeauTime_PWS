"use strict";

const bcrypt = require("bcrypt");

const {
    UniqueConstraintError,
    ValidationError
} = require("sequelize");

const { User } = require("../models");

const {
    createSession,
    refreshSession,
    getSessionUser,
    logoutSession
} = require("../services/sessionService");

const SALT_ROUNDS = 12;

// Format response JSON
function sendResponse(res, statusCode, message, data = null) {
    return res.status(statusCode).json({
        success: statusCode >= 200 && statusCode < 300,
        message,
        data
    });
}

// Penanganan kesalahan server
function serverError(res, error) {
    console.error("Authentication error:", error.name);

    return sendResponse(
        res,
        500,
        "Terjadi kesalahan pada server"
    );
}

// Mengambil data profil pengguna
function userProfile(user) {
    return {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        no_hp: user.no_hp,
        role: user.role
    };
}

// REGISTRASI PENGGUNA
async function register(req, res) {
    try {
        const {
            nama,
            email,
            no_hp,
            password
        } = req.body || {};

        // Validasi kelengkapan data
        if (
            nama == null ||
            email == null ||
            no_hp == null ||
            password == null
        ) {
            return sendResponse(
                res,
                400,
                "Semua data wajib diisi"
            );
        }

        // Validasi tipe data
        if (
            typeof nama !== "string" ||
            typeof email !== "string" ||
            typeof no_hp !== "string" ||
            typeof password !== "string"
        ) {
            return sendResponse(
                res,
                400,
                "Input tidak valid"
            );
        }

        // Normalisasi data
        const namaUser = nama.trim();
        const emailUser = email.trim().toLowerCase();
        const nomorHp = no_hp.trim();

        // Validasi input kosong
        if (
            namaUser === "" ||
            emailUser === "" ||
            nomorHp === "" ||
            password.trim() === ""
        ) {
            return sendResponse(
                res,
                400,
                "Semua data wajib diisi"
            );
        }

        // Validasi panjang nama
        if (Array.from(namaUser).length > 100) {
            return sendResponse(
                res,
                400,
                "Nama maksimal 100 karakter"
            );
        }

        // Validasi panjang email
        if (Buffer.byteLength(emailUser, "utf8") > 100) {
            return sendResponse(
                res,
                400,
                "Email maksimal 100 karakter"
            );
        }

        // Validasi format email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(emailUser)) {
            return sendResponse(
                res,
                400,
                "Format email tidak valid"
            );
        }

        // Validasi nomor HP
        const phoneRegex = /^\+?[0-9]{10,15}$/;

        if (!phoneRegex.test(nomorHp)) {
            return sendResponse(
                res,
                400,
                "Nomor HP harus terdiri dari 10-15 digit"
            );
        }

        // Validasi panjang minimal password
        if (Array.from(password).length < 6) {
            return sendResponse(
                res,
                400,
                "Password minimal 6 karakter"
            );
        }

        // Validasi panjang maksimal password
        if (Buffer.byteLength(password, "utf8") > 72) {
            return sendResponse(
                res,
                400,
                "Password maksimal 72 byte"
            );
        }

        // Validasi karakter null
        if (
            password.includes("\0") ||
            namaUser.includes("\0") ||
            emailUser.includes("\0")
        ) {
            return sendResponse(
                res,
                400,
                "Input mengandung karakter tidak valid"
            );
        }

        // Memeriksa email terdaftar
        const existingUser = await User.findOne({
            where: {
                email: emailUser
            },
            attributes: ["id_user"]
        });

        if (existingUser) {
            return sendResponse(
                res,
                409,
                "Email sudah terdaftar"
            );
        }

        // Hashing password menggunakan bcrypt
        const passwordHash = await bcrypt.hash(
            password,
            SALT_ROUNDS
        );

        // Menyimpan akun pelanggan
        const newUser = await User.create({
            nama: namaUser,
            email: emailUser,
            no_hp: nomorHp,
            password_hash: passwordHash,
            role: "pelanggan",
            refresh_token: null
        });

        return sendResponse(
            res,
            201,
            "Registrasi berhasil",
            userProfile(newUser)
        );

    } catch (error) {
        if (error instanceof UniqueConstraintError) {
            return sendResponse(
                res,
                409,
                "Email sudah terdaftar"
            );
        }

        if (error instanceof ValidationError) {
            return sendResponse(
                res,
                400,
                error.errors[0]?.message ||
                    "Data pengguna tidak valid"
            );
        }

        return serverError(res, error);
    }
}

// LOGIN PENGGUNA
async function login(req, res) {
    try {
        const {
            email,
            password
        } = req.body || {};

        // Validasi kelengkapan data
        if (email == null || password == null) {
            return sendResponse(
                res,
                400,
                "Email dan password wajib diisi"
            );
        }

        // Validasi tipe data
        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return sendResponse(
                res,
                400,
                "Input tidak valid"
            );
        }

        const emailUser = email.trim().toLowerCase();

        // Validasi input kosong
        if (
            emailUser === "" ||
            password.trim() === ""
        ) {
            return sendResponse(
                res,
                400,
                "Email dan password wajib diisi"
            );
        }

        // Validasi format email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            Buffer.byteLength(emailUser, "utf8") > 100 ||
            emailUser.includes("\0") ||
            !emailRegex.test(emailUser)
        ) {
            return sendResponse(
                res,
                400,
                "Format email tidak valid"
            );
        }

        // Validasi batas password
        if (
            Buffer.byteLength(password, "utf8") > 72 ||
            password.includes("\0")
        ) {
            return sendResponse(
                res,
                401,
                "Email atau password salah"
            );
        }

        // Mencari pengguna berdasarkan email
        const user = await User.findOne({
            where: {
                email: emailUser
            },
            attributes: [
                "id_user",
                "nama",
                "email",
                "password_hash",
                "no_hp",
                "role"
            ]
        });

        if (!user) {
            return sendResponse(
                res,
                401,
                "Email atau password salah"
            );
        }

        // Verifikasi password menggunakan bcrypt
        const validPassword = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!validPassword) {
            return sendResponse(
                res,
                401,
                "Email atau password salah"
            );
        }

        // Membuat sesi dan pasangan JWT
        const tokens = await createSession(user);

        if (!tokens) {
            return sendResponse(
                res,
                401,
                "Data akun berubah, silakan login ulang"
            );
        }

        res.set("Cache-Control", "no-store");

        return sendResponse(
            res,
            200,
            "Login berhasil",
            {
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token,
                user: userProfile(user)
            }
        );

    } catch (error) {
        return serverError(res, error);
    }
}

// REFRESH TOKEN
async function refreshToken(req, res) {
    try {
        const { refresh_token } = req.body || {};

        // Validasi refresh token
        if (
            typeof refresh_token !== "string" ||
            refresh_token.trim() === ""
        ) {
            return sendResponse(
                res,
                400,
                "Refresh token wajib diisi"
            );
        }

        // Memperbarui pasangan token
        const tokens = await refreshSession(
            refresh_token.trim()
        );

        if (!tokens) {
            return sendResponse(
                res,
                401,
                "Refresh token tidak valid atau kedaluwarsa"
            );
        }

        res.set("Cache-Control", "no-store");

        return sendResponse(
            res,
            200,
            "Token berhasil diperbarui",
            {
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token
            }
        );

    } catch (error) {
        return serverError(res, error);
    }
}

// LOGOUT PENGGUNA
async function logout(req, res) {
    try {
        const { refresh_token } = req.body || {};

        // Validasi refresh token
        if (
            typeof refresh_token !== "string" ||
            refresh_token.trim() === ""
        ) {
            return sendResponse(
                res,
                400,
                "Refresh token wajib diisi"
            );
        }

        // Mengakhiri sesi pengguna
        const logoutSuccess = await logoutSession(
            refresh_token.trim()
        );

        if (!logoutSuccess) {
            return sendResponse(
                res,
                401,
                "Refresh token tidak valid atau sudah logout"
            );
        }

        return sendResponse(
            res,
            200,
            "Logout berhasil"
        );

    } catch (error) {
        return serverError(res, error);
    }
}

// PROFIL PENGGUNA
async function me(req, res) {
    try {
        const authorization =
            req.get("Authorization") || "";

        // Mengambil Bearer Token
        const match = authorization
            .trim()
            .match(/^Bearer\s+(\S+)$/i);

        if (!match) {
            return sendResponse(
                res,
                401,
                "Access token wajib disertakan"
            );
        }

        const accessToken = match[1];

        // Memeriksa token dan sesi aktif
        const user = await getSessionUser(accessToken);

        if (!user) {
            return sendResponse(
                res,
                401,
                "Sesi tidak valid atau sudah berakhir"
            );
        }

        res.set("Cache-Control", "no-store");

        return sendResponse(
            res,
            200,
            "Data profil berhasil diambil",
            userProfile(user)
        );

    } catch (error) {
        return serverError(res, error);
    }
}

module.exports = {
    register,
    login,
    refreshToken,
    logout,
    me
};