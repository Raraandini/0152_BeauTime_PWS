"use strict";

const {
    getSessionUser
} = require("../services/sessionService");

// Middleware autentikasi pengguna
async function authMiddleware(req, res, next) {
    try {
        // Mengambil Authorization Header
        const authorization =
            req.get("Authorization") || "";

        // Memastikan token tersedia
        if (!authorization.trim()) {
            res.set("WWW-Authenticate", "Bearer");

            return res.status(401).json({
                success: false,
                message: "Access token wajib disertakan",
                data: null
            });
        }

        // Memeriksa format Bearer Token
        const match = authorization
            .trim()
            .match(/^Bearer\s+(\S+)$/i);

        if (!match) {
            res.set("WWW-Authenticate", "Bearer");

            return res.status(401).json({
                success: false,
                message: "Format Authorization tidak valid",
                data: null
            });
        }

        // Mengambil access token
        const accessToken = match[1];

        // Memverifikasi JWT dan sesi pengguna
        const user = await getSessionUser(accessToken);

        // Memastikan sesi masih aktif
        if (!user) {
            res.set(
                "WWW-Authenticate",
                'Bearer error="invalid_token"'
            );

            return res.status(401).json({
                success: false,
                message: "Access token tidak valid atau sesi telah berakhir",
                data: null
            });
        }

        // Menyimpan data pengguna pada request
        req.user = {
            id_user: user.id_user,
            nama: user.nama,
            email: user.email,
            no_hp: user.no_hp,
            role: user.role
        };

        // Melanjutkan ke middleware atau controller berikutnya
        return next();

    } catch (error) {
        console.error(
            "Authentication middleware error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server",
            data: null
        });
    }
}

module.exports = authMiddleware;