module.exports = (sequelize, DataTypes) => {
    const User = sequelize.define("User", {
        id_user: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        nama: {
            type: DataTypes.STRING(100),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Nama wajib diisi"
                },
                len: {
                    args: [1, 100],
                    msg: "Nama maksimal 100 karakter"
                }
            },
            set(value) {
                this.setDataValue(
                    "nama",
                    typeof value === "string"
                        ? value.trim()
                        : value
                );
            }
        },

        email: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: {
                    msg: "Email wajib diisi"
                },
                isEmail: {
                    msg: "Format email tidak valid"
                },
                len: {
                    args: [1, 100],
                    msg: "Email maksimal 100 karakter"
                }
            },
            set(value) {
                this.setDataValue(
                    "email",
                    typeof value === "string"
                        ? value.trim().toLowerCase()
                        : value
                );
            }
        },

        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Password wajib diisi"
                }
            }
        },

        no_hp: {
            type: DataTypes.STRING(20),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Nomor HP wajib diisi"
                },
                is: {
                    args: /^\+?[0-9]{10,15}$/,
                    msg: "Nomor HP harus terdiri dari 10 sampai 15 digit"
                }
            },
            set(value) {
                this.setDataValue(
                    "no_hp",
                    typeof value === "string"
                        ? value.trim()
                        : value
                );
            }
        },

        role: {
            type: DataTypes.ENUM("admin", "pelanggan"),
            allowNull: false,
            defaultValue: "pelanggan",
            validate: {
                isIn: {
                    args: [["admin", "pelanggan"]],
                    msg: "Role tidak valid"
                }
            }
        },

        refresh_token: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null
        }

    }, {
        tableName: "user",
        timestamps: false
    });

    // Menyembunyikan data sensitif dari respons JSON
    User.prototype.toJSON = function () {
        const values = { ...this.get() };

        delete values.password_hash;
        delete values.refresh_token;

        return values;
    };

    // Relasi User dengan Booking
    User.associate = (models) => {
        User.hasMany(models.Booking, {
            foreignKey: "id_user",
            as: "booking",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });
    };

    return User;
};