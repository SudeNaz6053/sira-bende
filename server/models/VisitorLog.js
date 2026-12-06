'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const VisitorLog = sequelize.define(
  'VisitorLog',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    visitorId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Ziyaretçi kimliği boş olamaz.' },
        len: { args: [1, 64], msg: 'Ziyaretçi kimliği en fazla 64 karakter olabilir.' },
      },
    },
    visitDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      validate: {
        isDate: { msg: 'Geçerli bir ziyaret tarihi giriniz.' },
      },
    },
  },
  {
    tableName: 'visitor_logs',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'uk_visitor_logs_visitor_date',
        unique: true,
        fields: ['visitor_id', 'visit_date'],
      },
    ],
  }
);

module.exports = VisitorLog;
