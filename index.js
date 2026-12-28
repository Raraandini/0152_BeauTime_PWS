require("dotenv").config({ quiet: true });

const express = require("express");

const {
    connectDatabase
} = require("./models");

const apiRoutes = require("./routes/api");

const app = express();

const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get("/api/health", async (req, res) => {
    try {
        await connectDatabase();

        return res.status(200).json({
            success: true,
            message: "BeauTime API berjalan dengan baik",
            data: {
                application: "BeauTime API",
                version: "1.0.0",
                database: "connected",
                status: "online"
            }
        });

    } catch (error) {
        console.error(
            "Database connection failed:",
            error.message
        );

        return res.status(503).json({
            success: false,
            message: "Layanan belum tersedia",
            data: null
        });
    }
});

// API Routes
app.use("/api", apiRoutes);

// Endpoint Not Found
app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Endpoint tidak ditemukan",
        data: null
    });
});

// Local Server
if (require.main === module && !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(
            `BeauTime API berjalan di http://localhost:${PORT}`
        );
    });
}

// Export Express Application
module.exports = app;