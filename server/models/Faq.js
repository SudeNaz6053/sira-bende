'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Faq = sequelize.define(
  'Faq',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    question: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'SSS sorusu boş bırakılamaz.' },
        len: { args: [2, 255], msg: 'SSS sorusu 2-255 karakter arasında olmalıdır.' },
      },
    },
    answer: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'SSS cevabı boş bırakılamaz.' },
        len: { args: [1, 5000], msg: 'SSS cevabı en fazla 5000 karakter olabilir.' },
      },
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        isInt: { msg: 'Sıra numarası tam sayı olmalıdır.' },
      },
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: 'faqs',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Faq;
