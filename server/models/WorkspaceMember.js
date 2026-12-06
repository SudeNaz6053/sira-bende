'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WorkspaceMember = sequelize.define(
  'WorkspaceMember',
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
    workspaceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('kurucu', 'yonetici', 'uye'),
      allowNull: false,
      defaultValue: 'uye',
      validate: {
        isIn: {
          args: [['kurucu', 'yonetici', 'uye']],
          msg: 'Geçersiz çalışma alanı rolü.',
        },
      },
    },
  },
  {
    tableName: 'workspace_members',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'uk_workspace_members_user_workspace',
        unique: true,
        fields: ['user_id', 'workspace_id'],
      },
    ],
  }
);

module.exports = WorkspaceMember;
