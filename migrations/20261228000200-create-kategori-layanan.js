"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable(
            "kategori_layanan",
            {
                id_kategori: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    autoIncrement: true,
                    primaryKey: true
                },

                nama_kategori: {
                    type: Sequelize.STRING(100),
                    allowNull: false,
                    unique: true
                },

                deskripsi: {
                    type: Sequelize.TEXT,
                    allowNull: true,
                    defaultValue: null
                }
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable(
            "kategori_layanan"
        );
    }
};