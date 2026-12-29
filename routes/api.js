"use strict";

const express = require("express");

const router = express.Router();

// Import controller
const authController = require(
    "../controller/authController"
);

// Authentication Routes

// Registrasi pelanggan
router.post(
    "/auth/register",
    authController.register
);

// Login pengguna
router.post(
    "/auth/login",
    authController.login
);

// Memperbarui access token dan refresh token
router.post(
    "/auth/refresh",
    authController.refreshToken
);

// Logout pengguna
router.post(
    "/auth/logout",
    authController.logout
);

// Mengambil profil pengguna
router.get(
    "/auth/me",
    authController.me
);

module.exports = router;