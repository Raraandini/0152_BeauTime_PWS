"use strict";

const crypto = require("node:crypto");

const { User } = require("../models");

const {
    createTokenPair,
    verifyAccessToken,
    verifyRefreshToken,
    hashRefreshToken,
    sessionIdForRefreshHash
} = require("../helpers/jwt");

// Membuat sesi setelah kredensial berhasil diverifikasi
async function createSession(user) {
    const tokens = createTokenPair(user);

    const refreshHash = hashRefreshToken(
        tokens.refresh_token
    );

    // Pastikan password belum berubah sejak diverifikasi
    const [affectedRows] = await User.update(
        {
            refresh_token: refreshHash
        },
        {
            where: {
                id_user: user.id_user,
                password_hash: user.password_hash
            }
        }
    );

    if (affectedRows !== 1) {
        return null;
    }

    return tokens;
}

// Memperbarui pasangan token
async function refreshSession(refreshToken) {
    const payload = verifyRefreshToken(refreshToken);

    if (!payload) {
        return null;
    }

    const oldRefreshHash =
        hashRefreshToken(refreshToken);

    // Memastikan refresh token masih aktif
    const user = await User.findOne({
        where: {
            id_user: payload.id_user,
            refresh_token: oldRefreshHash
        },
        attributes: [
            "id_user",
            "email",
            "role"
        ]
    });

    if (!user) {
        return null;
    }

    // Membuat pasangan token baru
    const tokens = createTokenPair(user);

    const newRefreshHash = hashRefreshToken(
        tokens.refresh_token
    );

    // Hanya satu permintaan yang dapat menukar token lama
    const [affectedRows] = await User.update(
        {
            refresh_token: newRefreshHash
        },
        {
            where: {
                id_user: user.id_user,
                refresh_token: oldRefreshHash
            }
        }
    );

    if (affectedRows !== 1) {
        return null;
    }

    return tokens;
}

// Memeriksa sesi pengguna berdasarkan access token
async function getSessionUser(accessToken) {
    const payload = verifyAccessToken(accessToken);

    if (!payload) {
        return null;
    }

    const user = await User.findByPk(
        payload.id_user,
        {
            attributes: [
                "id_user",
                "nama",
                "email",
                "no_hp",
                "role",
                "refresh_token"
            ],
            raw: true
        }
    );

    if (!user || !user.refresh_token) {
        return null;
    }

    const expectedSessionId =
        sessionIdForRefreshHash(user.refresh_token);

    // Memastikan access token berasal dari sesi aktif
    const validSession = crypto.timingSafeEqual(
        Buffer.from(expectedSessionId, "hex"),
        Buffer.from(payload.sid, "hex")
    );

    if (!validSession) {
        return null;
    }

    return {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        no_hp: user.no_hp,
        role: user.role
    };
}

// Mengakhiri sesi pengguna
async function logoutSession(refreshToken) {
    const payload = verifyRefreshToken(refreshToken);

    if (!payload) {
        return false;
    }

    const refreshHash =
        hashRefreshToken(refreshToken);

    const [affectedRows] = await User.update(
        {
            refresh_token: null
        },
        {
            where: {
                id_user: payload.id_user,
                refresh_token: refreshHash
            }
        }
    );

    return affectedRows === 1;
}

module.exports = {
    createSession,
    refreshSession,
    getSessionUser,
    logoutSession
};