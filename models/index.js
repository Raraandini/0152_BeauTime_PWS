"use strict";

const { Sequelize, DataTypes } = require("sequelize");

const {
    sequelize,
    connectDatabase
} = require("../config/db");

// Inisialisasi seluruh model BeauTime
const models = {
    User: require("./user")(sequelize, DataTypes),
    Kategori: require("./kategori")(sequelize, DataTypes),
    Layanan: require("./layanan")(sequelize, DataTypes),
    Jadwal: require("./jadwal")(sequelize, DataTypes),
    Booking: require("./booking")(sequelize, DataTypes)
};

// Menghubungkan seluruh relasi antarmodel
for (const model of Object.values(models)) {
    if (typeof model.associate === "function") {
        model.associate(models);
    }
}

// Mengekspor model dan koneksi database
module.exports = {
    sequelize,
    Sequelize,
    connectDatabase,
    ...models
};