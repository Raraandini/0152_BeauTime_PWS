"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("user", {
            id_user: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },

            nama: {
                type: Sequelize.STRING(100),
                allowNull: false
            },

            email: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },

            password_hash: {
                type: Sequelize.STRING(255),
                allowNull: false
            },

            no_hp: {
                type: Sequelize.STRING(20),
                allowNull: false
            },

            role: {
                type: Sequelize.ENUM(
                    "admin",
                    "pelanggan"
                ),
                allowNull: false,
                defaultValue: "pelanggan"
            },

            refresh_token: {
                type: Sequelize.TEXT,
                allowNull: true,
                defaultValue: null
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable("user");

        await queryInterface.sequelize.query(
            'DROP TYPE IF EXISTS "enum_user_role";'
        );
    }
};