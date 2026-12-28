module.exports = (sequelize, DataTypes) => {
    const Layanan = sequelize.define("Layanan", {
        id_layanan: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        id_kategori: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "kategori_layanan",
                key: "id_kategori"
            },
            onDelete: "RESTRICT",
            onUpdate: "CASCADE",
            validate: {
                isInt: {
                    msg: "ID kategori harus berupa bilangan bulat"
                },
                min: {
                    args: [1],
                    msg: "ID kategori tidak valid"
                }
            }
        },

        nama_layanan: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Nama layanan wajib diisi"
                },
                len: {
                    args: [1, 100],
                    msg: "Nama layanan maksimal 100 karakter"
                }
            },
            set(value) {
                this.setDataValue(
                    "nama_layanan",
                    typeof value === "string"
                        ? value.trim()
                        : value
                );
            }
        },

        deskripsi: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Deskripsi layanan wajib diisi"
                },
                validDeskripsi(value) {
                    if (typeof value !== "string") {
                        throw new Error(
                            "Deskripsi harus berupa teks"
                        );
                    }

                    if (Buffer.byteLength(value, "utf8") > 65535) {
                        throw new Error(
                            "Deskripsi layanan terlalu panjang"
                        );
                    }
                }
            },
            set(value) {
                this.setDataValue(
                    "deskripsi",
                    typeof value === "string"
                        ? value.trim()
                        : value
                );
            }
        },

        harga: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                validHarga(value) {
                    const harga = String(value).trim();

                    if (
                        !/^[0-9]{1,8}(\.[0-9]{1,2})?$/.test(harga) ||
                        Number(harga) <= 0
                    ) {
                        throw new Error(
                            "Harga harus positif, maksimal 99999999.99 dengan paling banyak dua angka desimal"
                        );
                    }
                }
            }
        },

        durasi_menit: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: {
                isInt: {
                    msg: "Durasi harus berupa bilangan bulat"
                },
                min: {
                    args: [1],
                    msg: "Durasi layanan minimal 1 menit"
                },
                max: {
                    args: [2147483647],
                    msg: "Durasi layanan terlalu besar"
                }
            }
        }

    }, {
        tableName: "layanan_treatment",
        timestamps: false
    });

    // Relasi Layanan dengan Kategori
    Layanan.associate = (models) => {
        Layanan.belongsTo(models.Kategori, {
            foreignKey: "id_kategori",
            as: "kategori",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });

        // Relasi Layanan dengan Booking
        Layanan.hasMany(models.Booking, {
            foreignKey: "id_layanan",
            as: "booking",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });
    };

    return Layanan;
};