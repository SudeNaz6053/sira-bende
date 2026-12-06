'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Announcement = sequelize.define(
  'Announcement',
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
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Duyuru başlığı boş bırakılamaz.' },
        len: { args: [2, 150], msg: 'Duyuru başlığı 2-150 karakter arasında olmalıdır.' },
      },
    },
    slug: {
      type: DataTypes.STRING(170),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Slug boş olamaz.' },
        len: { args: [1, 170], msg: 'Slug en fazla 170 karakter olabilir.' },
      },
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Duyuru içeriği boş bırakılamaz.' },
        len: { args: [1, 5000], msg: 'Duyuru içeriği en fazla 5000 karakter olabilir.' },
      },
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    isPublished: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'announcements',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'uk_announcements_slug',
        unique: true,
        fields: ['slug'],
      },
    ],
  }
);

module.exports = Announcement;
