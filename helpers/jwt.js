"use strict";

const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");

const ACCESS_SECRET = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

const ACCESS_EXPIRES =
    process.env.JWT_EXPIRES || "15m";

const REFRESH_EXPIRES =
    process.env.JWT_REFRESH_EXPIRES || "7d";

const ISSUER = "BeauTime";
const ALGORITHM = "HS256";

// Validasi konfigurasi JWT
if (
    !ACCESS_SECRET ||
    !REFRESH_SECRET ||
    ACCESS_SECRET.length < 32 ||
    REFRESH_SECRET.length < 32
) {
    throw new Error(
        "Konfigurasi JWT secret tidak valid"
    );
}

if (ACCESS_SECRET === REFRESH_SECRET) {
    throw new Error(
        "Access secret dan refresh secret harus berbeda"
    );
}

// Validasi masa berlaku token
if (
    !/^[1-9]\d*[smhd]$/.test(ACCESS_EXPIRES) ||
    !/^[1-9]\d*[smhd]$/.test(REFRESH_EXPIRES)
) {
    throw new Error(
        "Format masa berlaku JWT tidak valid"
    );
}

// Membuat ID token unik
function generateTokenId() {
    return crypto.randomBytes(16).toString("hex");
}

// Membuat hash refresh token
function hashRefreshToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

// Membuat session ID berdasarkan hash refresh token
function sessionIdForRefreshHash(refreshHash) {
    return crypto
        .createHash("sha256")
        .update("BeauTime/session/" + refreshHash)
        .digest("hex");
}

// Membuat access token
function generateAccessToken(user, sessionId) {
    const payload = {
        id_user: user.id_user,
        email: user.email,
        role: user.role,
        type: "access",
        sid: sessionId
    };

    return jwt.sign(
        payload,
        ACCESS_SECRET,
        {
            algorithm: ALGORITHM,
            expiresIn: ACCESS_EXPIRES,
            issuer: ISSUER,
            jwtid: generateTokenId()
        }
    );
}

// Membuat refresh token
function generateRefreshToken(user) {
    const payload = {
        id_user: user.id_user,
        type: "refresh"
    };

    return jwt.sign(
        payload,
        REFRESH_SECRET,
        {
            algorithm: ALGORITHM,
            expiresIn: REFRESH_EXPIRES,
            issuer: ISSUER,
            jwtid: generateTokenId()
        }
    );
}

// Membuat pasangan access dan refresh token
function createTokenPair(user) {
    if (
        !Number.isSafeInteger(user.id_user) ||
        user.id_user < 1 ||
        !["admin", "pelanggan"].includes(user.role) ||
        typeof user.email !== "string"
    ) {
        throw new Error("Data pengguna tidak valid");
    }

    const refreshToken = generateRefreshToken(user);

    const refreshHash = hashRefreshToken(refreshToken);

    const sessionId =
        sessionIdForRefreshHash(refreshHash);

    const accessToken =
        generateAccessToken(user, sessionId);

    return {
        access_token: accessToken,
        refresh_token: refreshToken
    };
}

// Memverifikasi token berdasarkan jenisnya
function verifyToken(token, expectedType) {
    if (
        typeof token !== "string" ||
        token.trim() === "" ||
        !["access", "refresh"].includes(expectedType)
    ) {
        return null;
    }

    const secret = expectedType === "access"
        ? ACCESS_SECRET
        : REFRESH_SECRET;

    try {
        const payload = jwt.verify(
            token,
            secret,
            {
                algorithms: [ALGORITHM],
                issuer: ISSUER
            }
        );

        if (
            typeof payload !== "object" ||
            payload === null ||
            payload.type !== expectedType ||
            !Number.isSafeInteger(payload.id_user) ||
            payload.id_user < 1 ||
            !Number.isInteger(payload.exp) ||
            typeof payload.jti !== "string"
        ) {
            return null;
        }

        if (expectedType === "access") {
            if (
                !["admin", "pelanggan"].includes(
                    payload.role
                ) ||
                typeof payload.email !== "string" ||
                typeof payload.sid !== "string" ||
                !/^[a-f0-9]{64}$/.test(payload.sid)
            ) {
                return null;
            }
        }

        return payload;

    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return null;
        }

        throw error;
    }
}

// Verifikasi access token
function verifyAccessToken(token) {
    return verifyToken(token, "access");
}

// Verifikasi refresh token
function verifyRefreshToken(token) {
    return verifyToken(token, "refresh");
}

module.exports = {
    createTokenPair,
    verifyAccessToken,
    verifyRefreshToken,
    hashRefreshToken,
    sessionIdForRefreshHash
};