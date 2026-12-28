module.exports = (sequelize, DataTypes) => {
    const Kategori = sequelize.define("Kategori", {
        id_kategori: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        nama_kategori: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
            validate: {
                notEmpty: {
                    msg: "Nama kategori wajib diisi"
                },
                len: {
                    args: [1, 100],
                    msg: "Nama kategori maksimal 100 karakter"
                }
            },
            set(value) {
                this.setDataValue(
                    "nama_kategori",
                    typeof value === "string"
                        ? value.trim()
                        : value
                );
            }
        },

        deskripsi: {
            type: DataTypes.TEXT,
            allowNull: true,
            defaultValue: null,
            set(value) {
                this.setDataValue(
                    "deskripsi",
                    typeof value === "string"
                        ? value.trim() || null
                        : value
                );
            }
        }

    }, {
        tableName: "kategori_layanan",
        timestamps: false
    });

    // Relasi Kategori dengan Layanan
    Kategori.associate = (models) => {
        Kategori.hasMany(models.Layanan, {
            foreignKey: "id_kategori",
            as: "layanan",
            onDelete: "RESTRICT",
            onUpdate: "CASCADE"
        });
    };

    return Kategori;
};