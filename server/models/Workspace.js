'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Workspace = sequelize.define(
  'Workspace',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Çalışma alanı adı boş bırakılamaz.' },
        len: { args: [2, 100], msg: 'Çalışma alanı adı 2-100 karakter arasında olmalıdır.' },
      },
    },
    slug: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Slug boş olamaz.' },
        len: { args: [1, 120], msg: 'Slug en fazla 120 karakter olabilir.' },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: { args: [0, 5000], msg: 'Açıklama en fazla 5000 karakter olabilir.' },
      },
    },
    category: {
      type: DataTypes.ENUM('ev', 'proje', 'ders', 'seyahat', 'spor', 'diger'),
      allowNull: false,
      defaultValue: 'diger',
      validate: {
        isIn: {
          args: [['ev', 'proje', 'ders', 'seyahat', 'spor', 'diger']],
          msg: 'Geçersiz çalışma alanı kategorisi.',
        },
      },
    },
  },
  {
    tableName: 'workspaces',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'uk_workspaces_slug',
        unique: true,
        fields: ['slug'],
      },
    ],
  }
);

module.exports = Workspace;
