const { Sequelize } = require("sequelize");
const pg = require("pg");

const configurations = require("./config");

const environment = process.env.NODE_ENV || "development";

const config = configurations[environment];

if (!config) {
    throw new Error("Environment database tidak dikenali.");
}

let sequelize;

if (config.use_env_variable) {
    const connectionUrl =
        process.env[config.use_env_variable];

    if (!connectionUrl) {
        throw new Error("POSTGRES_URL belum dikonfigurasi.");
    }

    sequelize = new Sequelize(connectionUrl, {
        dialect: config.dialect,
        dialectModule: pg,
        dialectOptions: config.dialectOptions,
        logging: config.logging
    });
} else {
    sequelize = new Sequelize(
        config.database,
        config.username,
        config.password,
        {
            host: config.host,
            port: config.port,
            dialect: config.dialect,
            dialectModule: pg,
            logging: config.logging
        }
    );
}

async function connectDatabase() {
    await sequelize.authenticate();
}

module.exports = {
    sequelize,
    connectDatabase
};