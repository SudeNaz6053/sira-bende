'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const UserSession = sequelize.define(
  'UserSession',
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
    userId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    lastSeenAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      validate: {
        isDate: { msg: 'Geçerli bir tarih giriniz.' },
      },
    },
  },
  {
    tableName: 'user_sessions',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'uk_user_sessions_visitor_id',
        unique: true,
        fields: ['visitor_id'],
      },
      {
        name: 'idx_user_sessions_last_seen_at',
        fields: ['last_seen_at'],
      },
    ],
  }
);

module.exports = UserSession;
