"use strict";

const bcrypt = require("bcrypt");

const {
    UniqueConstraintError,
    ValidationError
} = require("sequelize");

const { User } = require("../models");

const SALT_ROUNDS = 12;

// Registrasi akun pelanggan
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
            return res.status(400).json({
                success: false,
                message: "Semua data wajib diisi",
                data: null
            });
        }

        // Validasi tipe data
        if (
            typeof nama !== "string" ||
            typeof email !== "string" ||
            typeof no_hp !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Input tidak valid",
                data: null
            });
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
            return res.status(400).json({
                success: false,
                message: "Semua data wajib diisi",
                data: null
            });
        }

        // Validasi panjang nama
        if (Array.from(namaUser).length > 100) {
            return res.status(400).json({
                success: false,
                message: "Nama maksimal 100 karakter",
                data: null
            });
        }

        // Validasi panjang email
        if (Buffer.byteLength(emailUser, "utf8") > 100) {
            return res.status(400).json({
                success: false,
                message: "Email maksimal 100 karakter",
                data: null
            });
        }

        // Validasi format email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(emailUser)) {
            return res.status(400).json({
                success: false,
                message: "Format email tidak valid",
                data: null
            });
        }

        // Validasi nomor HP
        const phoneRegex = /^\+?[0-9]{10,15}$/;

        if (!phoneRegex.test(nomorHp)) {
            return res.status(400).json({
                success: false,
                message: "Nomor HP harus terdiri dari 10-15 digit",
                data: null
            });
        }

        // Validasi panjang minimal password
        if (Array.from(password).length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password minimal 6 karakter",
                data: null
            });
        }

        // Validasi batas maksimum password bcrypt
        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                success: false,
                message: "Password maksimal 72 byte",
                data: null
            });
        }

        // Validasi karakter null pada password
        if (
            password.includes("\0") ||
            namaUser.includes("\0") ||
            emailUser.includes("\0")
        ) {
            return res.status(400).json({
                success: false,
                message: "Input mengandung karakter tidak valid",
                data: null
            });
        }

        // Memeriksa apakah email sudah terdaftar
        const existingUser = await User.findOne({
            where: {
                email: emailUser
            },
            attributes: ["id_user"]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email sudah terdaftar",
                data: null
            });
        }

        // Hashing password menggunakan bcrypt
        const passwordHash = await bcrypt.hash(
            password,
            SALT_ROUNDS
        );

        // Menyimpan akun pelanggan ke database
        const newUser = await User.create({
            nama: namaUser,
            email: emailUser,
            no_hp: nomorHp,
            password_hash: passwordHash,
            role: "pelanggan",
            refresh_token: null
        });

        // Response registrasi berhasil
        return res.status(201).json({
            success: true,
            message: "Registrasi berhasil",
            data: {
                id_user: newUser.id_user,
                nama: newUser.nama,
                email: newUser.email,
                no_hp: newUser.no_hp,
                role: newUser.role
            }
        });

    } catch (error) {

        // Menangani duplikasi email dari database
        if (error instanceof UniqueConstraintError) {
            return res.status(409).json({
                success: false,
                message: "Email sudah terdaftar",
                data: null
            });
        }

        // Menangani validasi model Sequelize
        if (error instanceof ValidationError) {
            return res.status(400).json({
                success: false,
                message:
                    error.errors[0]?.message ||
                    "Data pengguna tidak valid",
                data: null
            });
        }

        // Menangani kesalahan server
        console.error("Registration error:", error.name);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
            data: null
        });
    }
}

module.exports = {
    register
};