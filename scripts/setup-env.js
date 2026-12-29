const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const rootDirectory = path.resolve(__dirname, "..");

const envPath = path.join(rootDirectory, ".env");
const examplePath = path.join(rootDirectory, ".env.example");

function generateSecret() {
    return crypto.randomBytes(64).toString("hex");
}

function setupEnvironment() {
    if (
        fs.existsSync(envPath) &&
        fs.readFileSync(envPath, "utf8").trim() !== ""
    ) {
        console.log("File .env sudah tersedia.");
        return;
    }

    if (!fs.existsSync(examplePath)) {
        console.error("File .env.example tidak ditemukan.");
        process.exitCode = 1;
        return;
    }

    let configuration = fs.readFileSync(examplePath, "utf8");

    if (!configuration.trim()) {
        console.error("File .env.example masih kosong.");
        process.exitCode = 1;
        return;
    }

    configuration = configuration.replace(
        /^JWT_SECRET=.*$/m,
        `JWT_SECRET=${generateSecret()}`
    );

    configuration = configuration.replace(
        /^JWT_REFRESH_SECRET=.*$/m,
        `JWT_REFRESH_SECRET=${generateSecret()}`
    );

    fs.writeFileSync(envPath, configuration, {
        encoding: "utf8",
        mode: 0o600
    });

    console.log("File .env berhasil dibuat.");
    console.log("JWT Secret berhasil dibuat.");
}

setupEnvironment();