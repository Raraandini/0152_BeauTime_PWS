"use strict";

require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("node:path");
const fs = require("node:fs");

const swagger = require("./docs/swagger");
const apiRoutes = require("./routes/api");

const {
    notFound,
    errorMiddleware
} = require("./middleware/errorMiddleware");

const app = express();

const PORT = Number(process.env.PORT || 3000);

const publicFolder = path.join(
    __dirname,
    "public"
);

const websiteFile = path.join(
    publicFolder,
    "index.html"
);

// Konfigurasi Express
app.disable("x-powered-by");

app.use(express.json({
    limit: "512kb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "512kb"
}));

// Halaman utama website
app.get("/", (req, res) => {

    if (!fs.existsSync(websiteFile)) {
        return res.status(404).send(
            "File public/index.html tidak ditemukan"
        );
    }

    res.set("Cache-Control", "no-store");

    return res.sendFile(websiteFile);
});

// File HTML, CSS, dan JavaScript
app.use(express.static(publicFolder));

// Endpoint API
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, apiRoutes);

// Dokumentasi Swagger
app.use(swagger);

// Error handling
app.use(notFound);
app.use(errorMiddleware);

// Menjalankan server
if (require.main === module && !process.env.VERCEL) {

    const server = app.listen(PORT);

    server.once("listening", () => {

        console.log("==================================");
        console.log("     BEAUTIME SERVER RUNNING");
        console.log("==================================");

        console.log(
            `Website    : http://localhost:${PORT}`
        );

        console.log(
            `Swagger    : http://localhost:${PORT}/api-docs`
        );

        console.log(
            `API Health : http://localhost:${PORT}/api/health`
        );

        console.log(
            "Folder website:",
            publicFolder
        );

        console.log(
            "Index HTML ditemukan:",
            fs.existsSync(websiteFile)
        );

        console.log("==================================");
    });

    server.once("error", error => {

        if (error.code === "EADDRINUSE") {
            console.error(
                `ERROR: Port ${PORT} sudah digunakan aplikasi lain.`
            );
        } else {
            console.error(
                "Server gagal dijalankan:",
                error.message
            );
        }

        process.exitCode = 1;
    });
}

module.exports = app;