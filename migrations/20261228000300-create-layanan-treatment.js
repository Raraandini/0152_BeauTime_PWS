"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable(
            "layanan_treatment",
            {
                id_layanan: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    autoIncrement: true,
                    primaryKey: true
                },

                id_kategori: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: {
                        model: "kategori_layanan",
                        key: "id_kategori"
                    },
                    onDelete: "RESTRICT",
                    onUpdate: "CASCADE"
                },

                nama_layanan: {
                    type: Sequelize.STRING(100),
                    allowNull: false
                },

                deskripsi: {
                    type: Sequelize.TEXT,
                    allowNull: false
                },

                harga: {
                    type: Sequelize.DECIMAL(10, 2),
                    allowNull: false
                },

                durasi_menit: {
                    type: Sequelize.INTEGER,
                    allowNull: false
                }
            }
        );

        // Index untuk pencarian berdasarkan kategori
        await queryInterface.addIndex(
            "layanan_treatment",
            ["id_kategori"],
            {
                name: "idx_layanan_id_kategori"
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable(
            "layanan_treatment"
        );
    }
};