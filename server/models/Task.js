'use strict';

const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Task = sequelize.define(
  'Task',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    workspaceId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    assignedTo: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
      validate: {
        notEmpty: { msg: 'Görev başlığı boş bırakılamaz.' },
        len: { args: [2, 150], msg: 'Görev başlığı 2-150 karakter arasında olmalıdır.' },
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: { args: [0, 5000], msg: 'Görev açıklaması en fazla 5000 karakter olabilir.' },
      },
    },
    difficulty: {
      type: DataTypes.ENUM('kolay', 'orta', 'zor', 'cok_zor'),
      allowNull: false,
      validate: {
        isIn: {
          args: [['kolay', 'orta', 'zor', 'cok_zor']],
          msg: 'Geçersiz görev zorluk derecesi.',
        },
      },
    },
    status: {
      type: DataTypes.ENUM('atandi', 'devam_ediyor', 'tamamlandi'),
      allowNull: false,
      defaultValue: 'atandi',
      validate: {
        isIn: {
          args: [['atandi', 'devam_ediyor', 'tamamlandi']],
          msg: 'Geçersiz görev durumu.',
        },
      },
    },
    dueDate: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: { msg: 'Geçerli bir son tarih giriniz.' },
      },
    },
    claimedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: { msg: 'Geçerli bir üstlenme tarihi giriniz.' },
      },
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      validate: {
        isDate: { msg: 'Geçerli bir tamamlanma tarihi giriniz.' },
      },
    },
  },
  {
    tableName: 'tasks',
    underscored: true,
    timestamps: true,
    indexes: [
      {
        name: 'idx_tasks_workspace_status',
        fields: ['workspace_id', 'status'],
      },
      {
        name: 'idx_tasks_assigned_to',
        fields: ['assigned_to'],
      },
    ],
  }
);

module.exports = Task;
