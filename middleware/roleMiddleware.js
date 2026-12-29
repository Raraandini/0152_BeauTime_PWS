"use strict";

// Daftar role yang tersedia pada BeauTime
const VALID_ROLES = [
    "admin",
    "pelanggan"
];

// Middleware otorisasi berdasarkan role
function roleMiddleware(allowedRoles) {

    // Mendukung satu role maupun beberapa role
    const roles = Array.isArray(allowedRoles)
        ? [...allowedRoles]
        : [allowedRoles];

    // Memastikan konfigurasi role valid
    if (
        roles.length === 0 ||
        roles.some(role => !VALID_ROLES.includes(role))
    ) {
        throw new TypeError(
            "Konfigurasi role tidak valid"
        );
    }

    return function (req, res, next) {

        // Memastikan pengguna sudah terautentikasi
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Pengguna belum terautentikasi",
                data: null
            });
        }

        // Mengambil role dari sesi pengguna
        const userRole = req.user.role;

        // Memastikan role pengguna diizinkan
        if (!roles.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: "Anda tidak memiliki hak akses",
                data: null
            });
        }

        // Melanjutkan request ke controller
        return next();
    };
}

module.exports = roleMiddleware;