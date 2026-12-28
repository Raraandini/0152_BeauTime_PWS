const { Op } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
    const Booking = sequelize.define("Booking", {
        id_booking: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        id_user: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "user",
                key: "id_user"
            },
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
            validate: {
                isInt: {
                    msg: "ID pengguna harus berupa bilangan bulat"
                },
                min: {
                    args: [1],
                    msg: "ID pengguna tidak valid"
                }
            }
        },

        id_layanan: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "layanan_treatment",
                key: "id_layanan"
            },
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
            validate: {
                isInt: {
                    msg: "ID layanan harus berupa bilangan bulat"
                },
                min: {
                    args: [1],
                    msg: "ID layanan tidak valid"
                }
            }
        },

        id_jadwal: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "jadwal_tersedia",
                key: "id_jadwal"
            },
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
            validate: {
                isInt: {
                    msg: "ID jadwal harus berupa bilangan bulat"
                },
                min: {
                    args: [1],
                    msg: "ID jadwal tidak valid"
                }
            }
        },

        nomor_antrean: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: {
                    msg: "Nomor antrean wajib diisi"
                },
                len: {
                    args: [1, 30],
                    msg: "Nomor antrean maksimal 30 karakter"
                }
            }
        },

        status_booking: {
            type: DataTypes.ENUM(
                "Menunggu",
                "Diproses",
                "Selesai",
                "Dibatalkan"
            ),
            allowNull: false,
            defaultValue: "Menunggu",
            validate: {
                isIn: {
                    args: [[
                        "Menunggu",
                        "Diproses",
                        "Selesai",
                        "Dibatalkan"
                    ]],
                    msg: "Status booking tidak valid"
                }
            }
        },

        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        }

    }, {
        tableName: "booking_reservasi",
        timestamps: false,

        indexes: [
            {
                name: "idx_booking_id_user",
                fields: ["id_user"]
            },
            {
                name: "idx_booking_id_layanan",
                fields: ["id_layanan"]
            },
            {
                name: "idx_booking_id_jadwal",
                fields: ["id_jadwal"]
            },
            {
                name: "unique_booking_jadwal_non_batal",
                unique: true,
                fields: ["id_jadwal"],
                where: {
                    status_booking: {
                        [Op.ne]: "Dibatalkan"
                    }
                }
            }
        ]
    });

    // Relasi Booking dengan User
    Booking.associate = (models) => {
        Booking.belongsTo(models.User, {
            foreignKey: "id_user",
            as: "user",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });

        // Relasi Booking dengan Layanan
        Booking.belongsTo(models.Layanan, {
            foreignKey: "id_layanan",
            as: "layanan",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });

        // Relasi Booking dengan Jadwal
        Booking.belongsTo(models.Jadwal, {
            foreignKey: "id_jadwal",
            as: "jadwal",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });
    };

    return Booking;
};