'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    firstName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Ad boş bırakılamaz.' },
        len: { args: [1, 50], msg: 'Ad 1-50 karakter arasında olmalıdır.' },
      },
    },
    lastName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Soyad boş bırakılamaz.' },
        len: { args: [1, 50], msg: 'Soyad 1-50 karakter arasında olmalıdır.' },
      },
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      set(value) {
        this.setDataValue(
          'email',
          typeof value === 'string' ? value.trim().toLowerCase() : value
        );
      },
      validate: {
        notEmpty: { msg: 'E-posta boş bırakılamaz.' },
        isEmail: { msg: 'Geçerli bir e-posta adresi giriniz.' },
        len: { args: [3, 255], msg: 'E-posta en fazla 255 karakter olabilir.' },
      },
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Şifre özeti boş olamaz.' },
      },
    },
    role: {
      type: DataTypes.ENUM('user', 'admin'),
      allowNull: false,
      defaultValue: 'user',
      validate: {
        isIn: {
          args: [['user', 'admin']],
          msg: 'Geçersiz kullanıcı rolü.',
        },
      },
    },
    // Profil fotoğrafı: yalnızca diskteki dosya adı (uuid.jpg/png/webp); yoksa NULL (baş harf yuvarlağı gösterilir)
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true,
      defaultValue: null,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'users',
    underscored: true,
    timestamps: true,
    // Güvenlik (SECURITY.md §2): normal sorgularda password_hash asla dönmez.
    defaultScope: {
      attributes: { exclude: ['passwordHash'] },
    },
    // Yalnızca giriş ve şifre değiştirme doğrulamasında açıkça çağrılır.
    scopes: {
      withPassword: {
        attributes: { exclude: [] },
      },
    },
    // İsimlendirilmiş indeks: sync({ alter: true }) tekrarlandığında yinelenen indeks üretmez.
    indexes: [
      {
        name: 'uk_users_email',
        unique: true,
        fields: ['email'],
      },
    ],
  }
);

module.exports = User;
