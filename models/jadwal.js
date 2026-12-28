module.exports = (sequelize, DataTypes) => {
    const Jadwal = sequelize.define("Jadwal", {
        id_jadwal: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        tanggal: {
            type: DataTypes.DATEONLY,
            allowNull: false,
            validate: {
                isDate: {
                    msg: "Tanggal tidak valid"
                },
                is: {
                    args: /^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$/,
                    msg: "Gunakan format tanggal YYYY-MM-DD"
                }
            }
        },

        jam_mulai: {
            type: DataTypes.TIME,
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Jam mulai wajib diisi"
                },
                is: {
                    args: /^(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/,
                    msg: "Gunakan format jam HH:MM:SS"
                }
            }
        },

        jam_selesai: {
            type: DataTypes.TIME,
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Jam selesai wajib diisi"
                },
                is: {
                    args: /^(?:[01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/,
                    msg: "Gunakan format jam HH:MM:SS"
                }
            }
        },

        status_tersedia: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }

    }, {
        tableName: "jadwal_tersedia",
        timestamps: false,

        // Validasi rentang waktu jadwal
        validate: {
            validasiRentangWaktu() {
                if (
                    this.jam_mulai &&
                    this.jam_selesai &&
                    this.jam_selesai <= this.jam_mulai
                ) {
                    throw new Error(
                        "Jam selesai harus setelah jam mulai"
                    );
                }
            }
        },

        // Mencegah duplikasi jadwal
        indexes: [
            {
                name: "unique_jadwal_tersedia",
                unique: true,
                fields: [
                    "tanggal",
                    "jam_mulai",
                    "jam_selesai"
                ]
            }
        ]
    });

    // Relasi Jadwal dengan Booking
    Jadwal.associate = (models) => {
        Jadwal.hasMany(models.Booking, {
            foreignKey: "id_jadwal",
            as: "booking",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });
    };

    return Jadwal;
};