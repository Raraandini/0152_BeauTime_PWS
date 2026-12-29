"use strict";

const express = require("express");

const router = express.Router();

// Import controller
const authController = require(
    "../controller/authController"
);

// Import middleware
const authMiddleware = require(
    "../middleware/authMiddleware"
);

const roleMiddleware = require(
    "../middleware/roleMiddleware"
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

// Profil pengguna admin dan pelanggan
router.get(
    "/auth/me",
    authMiddleware,
    roleMiddleware(["admin", "pelanggan"]),
    authController.me
);

module.exports = router;