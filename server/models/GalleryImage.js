'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const GalleryImage = sequelize.define(
  'GalleryImage',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    title: {
      type: DataTypes.STRING(100),
      allowNull: true,
      validate: {
        len: { args: [0, 100], msg: 'Görsel başlığı en fazla 100 karakter olabilir.' },
      },
    },
    description: {
      type: DataTypes.STRING(300),
      allowNull: true,
      validate: {
        len: { args: [0, 300], msg: 'Görsel açıklaması en fazla 300 karakter olabilir.' },
      },
    },
    imagePath: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Görsel dosya yolu boş olamaz.' },
      },
    },
  },
  {
    tableName: 'gallery_images',
    underscored: true,
    timestamps: true,
  }
);

module.exports = GalleryImage;
