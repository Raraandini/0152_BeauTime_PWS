"use strict";

// Seeder opsional untuk admin pertama. Jalankan lewat Sequelize CLI setelah migrasi.
// Nilai ADMIN_* berasal dari lingkungan lokal. Tidak ada akun atau kata sandi bawaan.
require("dotenv").config({ quiet: true });
const bcrypt = require("bcrypt");

module.exports = {
    async up(queryInterface, Sequelize) {
        const nama = process.env.ADMIN_NAMA?.trim();
        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const no_hp = process.env.ADMIN_NO_HP?.trim();
        const password = process.env.ADMIN_PASSWORD;

        if (!nama || Array.from(nama).length > 100 ||
            !email || Buffer.byteLength(email, "utf8") > 100 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !no_hp || !/^\+?[0-9]{10,15}$/.test(no_hp)) {
            throw new Error("Isi ADMIN_NAMA, ADMIN_EMAIL, dan ADMIN_NO_HP dengan data valid.");
        }
        if (!password || Array.from(password.trim()).length < 12 ||
            Buffer.byteLength(password, "utf8") > 72 || password.includes("\0")) {
            throw new Error("ADMIN_PASSWORD harus minimal 12 karakter dan maksimal 72 byte.");
        }

        const password_hash = await bcrypt.hash(password, 12);
        const db = queryInterface.sequelize;

        await db.transaction(async (transaction) => {
            const existing = await db.query(
                'SELECT role FROM "user" WHERE lower(email) = $email',
                { bind: { email }, type: Sequelize.QueryTypes.SELECT, transaction }
            );
            if (existing.length) {
                if (existing.length === 1 && existing[0].role === "admin") return;
                throw new Error("Email telah digunakan. Seeder tidak mengubah peran pengguna.");
            }
            await queryInterface.bulkInsert("user", [{
                nama, email, no_hp, password_hash, role: "admin", refresh_token: null
            }], { transaction });
        });
    },

    async down() {
        // Akun dapat memiliki aktivitas setelah seeding. Jangan hapus otomatis.
        throw new Error("Penghapusan admin memerlukan pemeriksaan manual.");
    }
};