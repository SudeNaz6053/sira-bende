'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Answer = sequelize.define(
  'Answer',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    questionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Cevap içeriği boş bırakılamaz.' },
        len: { args: [1, 5000], msg: 'Cevap içeriği 1-5000 karakter arasında olmalıdır.' },
      },
    },
  },
  {
    tableName: 'answers',
    underscored: true,
    timestamps: true,
  }
);

module.exports = Answer;
