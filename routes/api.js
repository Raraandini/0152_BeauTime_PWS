"use strict";

const express = require("express");

const router = express.Router();

// Import controller
const authController = require("../controller/authController");

// Authentication Routes
router.post("/auth/register", authController.register);

module.exports = router;