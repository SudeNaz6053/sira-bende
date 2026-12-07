'use strict';

/**
 * Uygulama içinde beklenen iş kuralı ve yetki hatalarını taşımak için kullanılır (AGENTS.md §3, SECURITY.md §14).
 * Örn: throw new AppError('Bu sayfaya erişim yetkiniz yok.', 403)
 * AppError olmayan hatalar merkezi errorHandler içinde beklenmeyen hata (500) sayılır ve mesajı gizlenir.
 */
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
