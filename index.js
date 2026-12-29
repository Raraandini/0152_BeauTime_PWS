"use strict";

require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");

const apiRoutes = require("./routes/api");
const swaggerRoutes = require("./docs/swagger");

const {
    notFound,
    errorMiddleware
} = require("./middleware/errorMiddleware");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// REST API
app.use("/api", apiRoutes);

// Swagger Documentation
app.use("/", swaggerRoutes);

// Website BeauTime
app.use(express.static(path.join(__dirname, "public")));

// Error Handling
app.use(notFound);
app.use(errorMiddleware);

// Local Server
if (require.main === module && !process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(
            `BeauTime API berjalan di http://localhost:${PORT}`
        );
    });
}

// Export for Vercel
module.exports = app;
