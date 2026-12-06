'use strict';

const { sequelize, testConnection } = require('../config/database');

const User = require('./User');
const Workspace = require('./Workspace');
const WorkspaceMember = require('./WorkspaceMember');
const Task = require('./Task');
const Announcement = require('./Announcement');
const GalleryImage = require('./GalleryImage');
const Faq = require('./Faq');
const Question = require('./Question');
const Answer = require('./Answer');
const UserSession = require('./UserSession');
const VisitorLog = require('./VisitorLog');

// 1) Kullanıcı <-> Çalışma Alanı Üyeliği <-> Çalışma Alanı (DATABASE.md, V41, V42)
const memberUserFk = { name: 'userId', field: 'user_id', allowNull: false };
const memberWorkspaceFk = { name: 'workspaceId', field: 'workspace_id', allowNull: false };

User.hasMany(WorkspaceMember, {
  as: 'memberships',
  foreignKey: memberUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
WorkspaceMember.belongsTo(User, {
  as: 'user',
  foreignKey: memberUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

Workspace.hasMany(WorkspaceMember, {
  as: 'memberships',
  foreignKey: memberWorkspaceFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
WorkspaceMember.belongsTo(Workspace, {
  as: 'workspace',
  foreignKey: memberWorkspaceFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// Çoka-çok kısayol: unique: false ile WorkspaceMember içindeki id PK ve isimlendirilmiş UK korunur.
User.belongsToMany(Workspace, {
  through: { model: WorkspaceMember, unique: false },
  as: 'workspaces',
  foreignKey: memberUserFk,
  otherKey: memberWorkspaceFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Workspace.belongsToMany(User, {
  through: { model: WorkspaceMember, unique: false },
  as: 'members',
  foreignKey: memberWorkspaceFk,
  otherKey: memberUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// 2) Çalışma Alanı <-> Görevler
const taskWorkspaceFk = { name: 'workspaceId', field: 'workspace_id', allowNull: false };

Workspace.hasMany(Task, {
  as: 'tasks',
  foreignKey: taskWorkspaceFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Task.belongsTo(Workspace, {
  as: 'workspace',
  foreignKey: taskWorkspaceFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// 3) Görevi oluşturan ve göreve atanan kullanıcılar (silinirse SET NULL — V41)
const taskCreatorFk = { name: 'createdBy', field: 'created_by', allowNull: true };
const taskAssigneeFk = { name: 'assignedTo', field: 'assigned_to', allowNull: true };

User.hasMany(Task, {
  as: 'createdTasks',
  foreignKey: taskCreatorFk,
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});
Task.belongsTo(User, {
  as: 'creator',
  foreignKey: taskCreatorFk,
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});

User.hasMany(Task, {
  as: 'assignedTasks',
  foreignKey: taskAssigneeFk,
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});
Task.belongsTo(User, {
  as: 'assignee',
  foreignKey: taskAssigneeFk,
  onDelete: 'SET NULL',
  onUpdate: 'CASCADE',
});

// 4) Kullanıcı <-> Duyurular ve Galeri Görselleri
const contentUserFk = { name: 'userId', field: 'user_id', allowNull: false };

User.hasMany(Announcement, {
  as: 'announcements',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Announcement.belongsTo(User, {
  as: 'author',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

User.hasMany(GalleryImage, {
  as: 'galleryImages',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
GalleryImage.belongsTo(User, {
  as: 'uploader',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// 5) Kullanıcı <-> Sorular <-> Cevaplar
const answerQuestionFk = { name: 'questionId', field: 'question_id', allowNull: false };

User.hasMany(Question, {
  as: 'questions',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Question.belongsTo(User, {
  as: 'author',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

Question.hasMany(Answer, {
  as: 'answers',
  foreignKey: answerQuestionFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Answer.belongsTo(Question, {
  as: 'question',
  foreignKey: answerQuestionFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

User.hasMany(Answer, {
  as: 'answers',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
Answer.belongsTo(User, {
  as: 'author',
  foreignKey: contentUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

// 6) Kullanıcı <-> Çevrimiçi Takip Satırları (user_id NULL = misafir; kullanıcı silinirse CASCADE — V41)
const sessionUserFk = { name: 'userId', field: 'user_id', allowNull: true };

User.hasMany(UserSession, {
  as: 'sessions',
  foreignKey: sessionUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});
UserSession.belongsTo(User, {
  as: 'user',
  foreignKey: sessionUserFk,
  onDelete: 'CASCADE',
  onUpdate: 'CASCADE',
});

module.exports = {
  sequelize,
  testConnection,
  User,
  Workspace,
  WorkspaceMember,
  Task,
  Announcement,
  GalleryImage,
  Faq,
  Question,
  Answer,
  UserSession,
  VisitorLog,
};
