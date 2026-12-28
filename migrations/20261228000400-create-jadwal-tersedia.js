"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.transaction(
            async (transaction) => {

                // Membuat tabel jadwal tersedia
                await queryInterface.createTable(
                    "jadwal_tersedia",
                    {
                        id_jadwal: {
                            type: Sequelize.INTEGER,
                            allowNull: false,
                            autoIncrement: true,
                            primaryKey: true
                        },

                        tanggal: {
                            type: Sequelize.DATEONLY,
                            allowNull: false
                        },

                        jam_mulai: {
                            type: Sequelize.TIME,
                            allowNull: false
                        },

                        jam_selesai: {
                            type: Sequelize.TIME,
                            allowNull: false
                        },

                        status_tersedia: {
                            type: Sequelize.BOOLEAN,
                            allowNull: false,
                            defaultValue: true
                        }
                    },
                    {
                        transaction
                    }
                );

                // Mencegah duplikasi jadwal
                await queryInterface.addIndex(
                    "jadwal_tersedia",
                    [
                        "tanggal",
                        "jam_mulai",
                        "jam_selesai"
                    ],
                    {
                        name: "unique_jadwal_tersedia",
                        unique: true,
                        transaction
                    }
                );

                // Validasi jam selesai setelah jam mulai
                await queryInterface.sequelize.query(
                    `
                    ALTER TABLE "jadwal_tersedia"
                    ADD CONSTRAINT "check_rentang_jadwal"
                    CHECK ("jam_selesai" > "jam_mulai")
                    `,
                    {
                        transaction
                    }
                );

                // Mencegah jadwal yang saling bertabrakan
                await queryInterface.sequelize.query(
                    `
                    ALTER TABLE "jadwal_tersedia"
                    ADD CONSTRAINT "exclude_jadwal_bentrok"
                    EXCLUDE USING gist (
                        tsrange(
                            "tanggal" + "jam_mulai",
                            "tanggal" + "jam_selesai",
                            '[)'
                        ) WITH &&
                    )
                    `,
                    {
                        transaction
                    }
                );
            }
        );
    },

    async down(queryInterface) {
        await queryInterface.dropTable(
            "jadwal_tersedia"
        );
    }
};