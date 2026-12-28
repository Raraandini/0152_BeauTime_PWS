"use strict";

const { Op } = require("sequelize");

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.transaction(
            async (transaction) => {

                // Membuat tabel booking reservasi
                await queryInterface.createTable(
                    "booking_reservasi",
                    {
                        id_booking: {
                            type: Sequelize.INTEGER,
                            allowNull: false,
                            autoIncrement: true,
                            primaryKey: true
                        },

                        id_user: {
                            type: Sequelize.INTEGER,
                            allowNull: false,
                            references: {
                                model: "user",
                                key: "id_user"
                            },
                            onDelete: "RESTRICT",
                            onUpdate: "CASCADE"
                        },

                        id_layanan: {
                            type: Sequelize.INTEGER,
                            allowNull: false,
                            references: {
                                model: "layanan_treatment",
                                key: "id_layanan"
                            },
                            onDelete: "RESTRICT",
                            onUpdate: "CASCADE"
                        },

                        id_jadwal: {
                            type: Sequelize.INTEGER,
                            allowNull: false,
                            references: {
                                model: "jadwal_tersedia",
                                key: "id_jadwal"
                            },
                            onDelete: "RESTRICT",
                            onUpdate: "CASCADE"
                        },

                        nomor_antrean: {
                            type: Sequelize.STRING(30),
                            allowNull: false,
                            unique: true
                        },

                        status_booking: {
                            type: Sequelize.ENUM(
                                "Menunggu",
                                "Diproses",
                                "Selesai",
                                "Dibatalkan"
                            ),
                            allowNull: false,
                            defaultValue: "Menunggu"
                        },

                        created_at: {
                            type: Sequelize.DATE,
                            allowNull: false,
                            defaultValue: Sequelize.literal(
                                "CURRENT_TIMESTAMP"
                            )
                        }
                    },
                    {
                        transaction
                    }
                );

                // Index pencarian berdasarkan pengguna
                await queryInterface.addIndex(
                    "booking_reservasi",
                    ["id_user"],
                    {
                        name: "idx_booking_id_user",
                        transaction
                    }
                );

                // Index pencarian berdasarkan layanan
                await queryInterface.addIndex(
                    "booking_reservasi",
                    ["id_layanan"],
                    {
                        name: "idx_booking_id_layanan",
                        transaction
                    }
                );

                // Index pencarian berdasarkan jadwal
                await queryInterface.addIndex(
                    "booking_reservasi",
                    ["id_jadwal"],
                    {
                        name: "idx_booking_id_jadwal",
                        transaction
                    }
                );

                // Mencegah double booking
                await queryInterface.addIndex(
                    "booking_reservasi",
                    ["id_jadwal"],
                    {
                        name: "unique_booking_jadwal_non_batal",
                        unique: true,
                        where: {
                            status_booking: {
                                [Op.ne]: "Dibatalkan"
                            }
                        },
                        transaction
                    }
                );
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.sequelize.transaction(
            async (transaction) => {

                await queryInterface.dropTable(
                    "booking_reservasi",
                    {
                        transaction
                    }
                );

                await queryInterface.sequelize.query(
                    'DROP TYPE IF EXISTS "enum_booking_reservasi_status_booking";',
                    {
                        transaction
                    }
                );
            }
        );
    }
};