'use strict';

const { sequelize, Question, Answer, User } = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { generateUniqueSlug } = require('../utils/slug');
const { formatDateTr } = require('../utils/taskHelpers');
const {
  collectFieldErrors,
  parsePositiveId,
  makeExcerpt,
} = require('../utils/validation');
const {
  buildInitials,
  pickMemberColorIndex,
} = require('../middleware/locals');

const PAGE_SIZE = 10;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// /sorular/sor sabit rotasıyla çakışmaması için ayrılmış slug kelimeleri
const RESERVED_QUESTION_SLUGS = ['sor', 'yeni'];

/**
 * Kullanıcı nesnesini e-posta taşımayan güvenli görünüm modeline çevirir (SECURITY.md §15, G7).
 */
function buildAuthorView(author, fallbackUserId = null) {
  const fullName = author
    ? `${author.firstName || ''} ${author.lastName || ''}`.replace(/\s+/g, ' ').trim()
    : '';
  const safeName = fullName || 'Kullanıcı';
  const authorId =
    author && author.id
      ? Number(author.id)
      : Number(fallbackUserId) || null;

  return {
    id: authorId,
    name: safeName,
    initials: buildInitials(safeName),
    colorIndex: pickMemberColorIndex(authorId),
  };
}

/**
 * Silme yetkisi kontrolü: kayıt sahibi kendi soru/cevabını silebilir, admin tümünü silebilir.
 */
function canDeleteRecord(recordUserId, session) {
  if (!session || !session.userId) {
    return false;
  }
  return (
    Number(recordUserId) === Number(session.userId) ||
    session.role === 'admin'
  );
}

function toQuestionView(item, options = {}) {
  const { withExcerpt = false, answerCount = 0, session = null } = options;
  return {
    id: item.id,
    userId: item.userId,
    title: item.title,
    slug: item.slug,
    content: item.content,
    excerpt: withExcerpt ? makeExcerpt(item.content, 160) : '',
    dateFormatted: formatDateTr(item.createdAt),
    author: buildAuthorView(item.author, item.userId),
    answerCount: Number(answerCount) || 0,
    canDelete: canDeleteRecord(item.userId, session),
  };
}

function toAnswerView(item, session = null) {
  return {
    id: item.id,
    userId: item.userId,
    content: item.content,
    dateFormatted: formatDateTr(item.createdAt),
    author: buildAuthorView(item.author, item.userId),
    canDelete: canDeleteRecord(item.userId, session),
  };
}

/**
 * Form gövdesinden YALNIZCA izin verilen soru alanlarını ayıklar (mass assignment engeli).
 * userId, slug, id gibi alanlar body'den asla alınmaz.
 */
function extractQuestionFields(body) {
  const safe = body && typeof body === 'object' ? body : {};
  return {
    title: typeof safe.title === 'string' ? safe.title.replace(/\s+/g, ' ').trim() : '',
    content: typeof safe.content === 'string' ? safe.content.replace(/\r\n?/g, '\n').trim() : '',
  };
}

/**
 * Form gövdesinden YALNIZCA izin verilen cevap alanını ayıklar (mass assignment engeli).
 * questionId, userId, id gibi alanlar body'den asla alınmaz.
 */
function extractAnswerFields(body) {
  const safe = body && typeof body === 'object' ? body : {};
  return {
    content: typeof safe.content === 'string' ? safe.content.replace(/\r\n?/g, '\n').trim() : '',
  };
}

/**
 * Slug doğrular ve soruyu cevaplarıyla (eskiden yeniye) getirir; bulunamazsa 404 fırlatır.
 */
async function findQuestionWithAnswersBySlugOr404(rawSlug) {
  const slug = typeof rawSlug === 'string' ? rawSlug : '';
  if (!SLUG_PATTERN.test(slug) || slug.length > 170) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  const question = await Question.findOne({
    where: { slug },
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['id', 'firstName', 'lastName'], // G7: e-posta çekilmez
        required: false,
      },
    ],
  });

  if (!question) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  const answerRows = await Answer.findAll({
    where: { questionId: question.id },
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['id', 'firstName', 'lastName'], // G7: e-posta çekilmez
        required: false,
      },
    ],
    order: [
      ['createdAt', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  return { question, answerRows };
}

/* ======================== HERKESE AÇIK SAYFALAR ======================== */

/**
 * GET /sorular — en yeni üstte, sayfa başı 10 (?sayfa=N doğrulamalı).
 */
async function listQuestions(req, res) {
  const rawPage = typeof req.query.sayfa === 'string' ? req.query.sayfa : '';
  let page = /^[1-9]\d{0,5}$/.test(rawPage) ? Number(rawPage) : 1;

  const total = await Question.count();
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > totalPages) {
    page = totalPages;
  }

  const rows = await Question.findAll({
    include: [
      {
        model: User,
        as: 'author',
        attributes: ['id', 'firstName', 'lastName'], // G7: e-posta çekilmez
        required: false,
      },
    ],
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  });

  const questionIds = rows.map((row) => row.id);
  const answerCountMap = new Map();

  if (questionIds.length > 0) {
    const groupedCounts = await Answer.findAll({
      where: { questionId: questionIds },
      attributes: [
        'questionId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'cnt'],
      ],
      group: ['questionId'],
      raw: true,
    });

    for (const item of groupedCounts) {
      const qId = Number(item.questionId ?? item.question_id);
      answerCountMap.set(qId, Number(item.cnt) || 0);
    }
  }

  const questions = rows.map((row) =>
    toQuestionView(row, {
      withExcerpt: true,
      answerCount: answerCountMap.get(row.id) || 0,
      session: req.session,
    })
  );

  return res.render('questions/index', {
    pageTitle: 'Soru-Cevap',
    questions,
    page,
    totalPages,
    total,
  });
}

/**
 * GET /sorular/:slug — soru detayı + cevaplar (eskiden yeniye).
 */
async function showQuestion(req, res) {
  const { question, answerRows } = await findQuestionWithAnswersBySlugOr404(
    req.params.slug
  );

  return res.render('questions/show', {
    pageTitle: question.title,
    question: toQuestionView(question, {
      answerCount: answerRows.length,
      session: req.session,
    }),
    answers: answerRows.map((ans) => toAnswerView(ans, req.session)),
    answerErrors: {},
    answerFormData: { content: '' },
    loginReturnUrl: `/giris?url=${encodeURIComponent(`/sorular/${question.slug}`)}`,
  });
}

/* ======================== GİRİŞ YAPMIŞ KULLANICI ======================== */

/**
 * GET /sorular/sor — soru sorma formu (isAuth ile korunur).
 */
function newQuestionPage(req, res) {
  return res.render('questions/form', {
    pageTitle: 'Soru Sor',
    errors: {},
    formData: { title: '', content: '' },
  });
}

/**
 * POST /sorular/sor — yeni soru oluştur.
 * Soran kişi (userId) session'dan, slug başlıktan sunucuda üretilir.
 */
async function createQuestion(req, res) {
  const formData = extractQuestionFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('questions/form', {
      pageTitle: 'Soru Sor',
      errors,
      formData,
    });
  }

  const created = await sequelize.transaction(async (transaction) => {
    const slug = await generateUniqueSlug(Question, formData.title, {
      transaction,
      reservedSlugs: RESERVED_QUESTION_SLUGS,
      fallback: 'soru',
    });

    return Question.create(
      {
        userId: req.session.userId,
        title: formData.title,
        slug,
        content: formData.content,
      },
      { transaction }
    );
  });

  setFlash(req, 'success', 'Sorun yayınlandı.');
  return res.redirect(`/sorular/${created.slug}`);
}

/**
 * POST /sorular/:slug/cevap — soruya cevap yaz.
 * Cevaplayan (userId) session'dan, questionId adresteki sorudan alınır.
 */
async function createAnswer(req, res) {
  const { question, answerRows } = await findQuestionWithAnswersBySlugOr404(
    req.params.slug
  );
  const formData = extractAnswerFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('questions/show', {
      pageTitle: question.title,
      question: toQuestionView(question, {
        answerCount: answerRows.length,
        session: req.session,
      }),
      answers: answerRows.map((ans) => toAnswerView(ans, req.session)),
      answerErrors: errors,
      answerFormData: formData,
      loginReturnUrl: `/giris?url=${encodeURIComponent(`/sorular/${question.slug}`)}`,
    });
  }

  await Answer.create({
    questionId: question.id,
    userId: req.session.userId,
    content: formData.content,
  });

  setFlash(req, 'success', 'Cevabın eklendi.');
  return res.redirect(`/sorular/${question.slug}`);
}

/**
 * POST /sorular/:id/sil — yalnızca sorunun sahibi veya admin silebilir; aksi halde 403.
 * Soru silinince cevapları da veritabanı ON DELETE CASCADE kuralıyla silinir.
 */
async function deleteQuestion(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  const question = await Question.findByPk(id);
  if (!question) {
    throw new AppError('Soru bulunamadı.', 404);
  }

  if (!canDeleteRecord(question.userId, req.session)) {
    throw new AppError('Bu soruyu silme yetkiniz bulunmuyor.', 403);
  }

  await question.destroy();

  setFlash(req, 'success', 'Soru ve bağlı cevapları silindi.');
  return res.redirect('/sorular');
}

/**
 * POST /cevaplar/:id/sil — yalnızca cevabın sahibi veya admin silebilir; aksi halde 403.
 */
async function deleteAnswer(req, res) {
  const id = parsePositiveId(req.params.id);
  if (!id) {
    throw new AppError('Cevap bulunamadı.', 404);
  }

  const answer = await Answer.findByPk(id, {
    include: [
      {
        model: Question,
        as: 'question',
        attributes: ['id', 'slug'],
        required: true,
      },
    ],
  });

  if (!answer) {
    throw new AppError('Cevap bulunamadı.', 404);
  }

  if (!canDeleteRecord(answer.userId, req.session)) {
    throw new AppError('Bu cevabı silme yetkiniz bulunmuyor.', 403);
  }

  const targetSlug = answer.question.slug;
  await answer.destroy();

  setFlash(req, 'success', 'Cevap silindi.');
  return res.redirect(`/sorular/${targetSlug}`);
}

module.exports = {
  listQuestions,
  showQuestion,
  newQuestionPage,
  createQuestion,
  createAnswer,
  deleteQuestion,
  deleteAnswer,
};
