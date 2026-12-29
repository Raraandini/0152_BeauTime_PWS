require("dotenv").config({ quiet: true });

const development = {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_DATABASE,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    dialect: process.env.DB_DIALECT || "postgres",
    logging: false
};

const production = {
    use_env_variable: "POSTGRES_URL",
    dialect: "postgres",
    logging: false,

    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: true,

            ca: process.env.SUPABASE_CA_BASE64
                ? Buffer.from(
                    process.env.SUPABASE_CA_BASE64,
                    "base64"
                ).toString("utf8")
                : undefined
        }
    }
};

module.exports = {
    development,
    production
};