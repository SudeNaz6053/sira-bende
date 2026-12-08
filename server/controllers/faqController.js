'use strict';

const { Faq } = require('../models');
const AppError = require('../utils/AppError');
const { setFlash } = require('../utils/flash');
const { collectFieldErrors, parsePositiveId } = require('../utils/validation');

/**
 * Form gövdesinden YALNIZCA izin verilen alanları ayıklar (mass assignment engeli).
 * Sıra numarası sayıya doğrulama başarılıysa çevrilir; değilse ham metin formda geri gösterilir.
 */
function extractFormFields(body) {
  const safe = body && typeof body === 'object' ? body : {};
  return {
    question: typeof safe.question === 'string' ? safe.question.replace(/\s+/g, ' ').trim() : '',
    answer: typeof safe.answer === 'string' ? safe.answer.replace(/\r\n?/g, '\n').trim() : '',
    sortOrder: typeof safe.sortOrder === 'string' ? safe.sortOrder.trim() : '',
  };
}

function toView(item) {
  return {
    id: item.id,
    question: item.question,
    answer: item.answer,
    sortOrder: item.sortOrder,
    isActive: item.isActive,
  };
}

/* ======================== HERKESE AÇIK SAYFA ======================== */

/** GET /sss — aktif SSS'ler sıra numarasına göre (küçük üstte), eşitlikte id'ye göre. */
async function listPublicFaqs(req, res) {
  const rows = await Faq.findAll({
    where: { isActive: true },
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  return res.render('faq/index', {
    pageTitle: 'Sıkça Sorulan Sorular',
    faqs: rows.map(toView),
  });
}

/* ============================ ADMIN YÖNETİMİ ============================ */

async function findFaqOr404(rawId) {
  const id = parsePositiveId(rawId);
  if (!id) {
    throw new AppError('SSS kaydı bulunamadı.', 404);
  }
  const faq = await Faq.findByPk(id);
  if (!faq) {
    throw new AppError('SSS kaydı bulunamadı.', 404);
  }
  return faq;
}

/** GET /admin/sss */
async function adminListFaqs(req, res) {
  const rows = await Faq.findAll({
    order: [
      ['sortOrder', 'ASC'],
      ['id', 'ASC'],
    ],
  });

  return res.render('admin/faqs/index', {
    pageTitle: 'SSS\'yi Yönet',
    faqs: rows.map(toView),
  });
}

/** GET /admin/sss/yeni — yeni kayıt için sıra numarası, mevcut en büyükten 10 fazla önerilir. */
async function adminNewFaqPage(req, res) {
  const maxOrder = await Faq.max('sortOrder');
  const suggested = Math.min(999, (Number.isInteger(maxOrder) ? maxOrder : 0) + 10);

  return res.render('admin/faqs/form', {
    pageTitle: 'Yeni SSS',
    mode: 'create',
    formAction: '/admin/sss',
    errors: {},
    formData: { question: '', answer: '', sortOrder: String(suggested) },
  });
}

/** POST /admin/sss */
async function adminCreateFaq(req, res) {
  const formData = extractFormFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('admin/faqs/form', {
      pageTitle: 'Yeni SSS',
      mode: 'create',
      formAction: '/admin/sss',
      errors,
      formData,
    });
  }

  await Faq.create({
    question: formData.question,
    answer: formData.answer,
    sortOrder: Number(formData.sortOrder),
    isActive: true,
  });

  setFlash(req, 'success', 'SSS kaydı eklendi.');
  return res.redirect('/admin/sss');
}

/** GET /admin/sss/:id/duzenle */
async function adminEditFaqPage(req, res) {
  const faq = await findFaqOr404(req.params.id);

  return res.render('admin/faqs/form', {
    pageTitle: 'SSS Düzenle',
    mode: 'edit',
    formAction: `/admin/sss/${faq.id}`,
    errors: {},
    formData: {
      question: faq.question,
      answer: faq.answer,
      sortOrder: String(faq.sortOrder),
    },
  });
}

/** POST /admin/sss/:id */
async function adminUpdateFaq(req, res) {
  const faq = await findFaqOr404(req.params.id);
  const formData = extractFormFields(req.body);
  const errors = collectFieldErrors(req);

  if (errors) {
    return res.status(422).render('admin/faqs/form', {
      pageTitle: 'SSS Düzenle',
      mode: 'edit',
      formAction: `/admin/sss/${faq.id}`,
      errors,
      formData,
    });
  }

  faq.question = formData.question;
  faq.answer = formData.answer;
  faq.sortOrder = Number(formData.sortOrder);
  await faq.save();

  setFlash(req, 'success', 'SSS kaydı güncellendi.');
  return res.redirect('/admin/sss');
}

/** POST /admin/sss/:id/aktif — aktif / pasif aç-kapa. Pasif kayıt /sss sayfasında görünmez. */
async function adminToggleFaqActive(req, res) {
  const faq = await findFaqOr404(req.params.id);
  faq.isActive = !faq.isActive;
  await faq.save();

  setFlash(
    req,
    'success',
    faq.isActive ? 'SSS kaydı aktif edildi.' : 'SSS kaydı pasife alındı; artık herkese görünmez.'
  );
  return res.redirect('/admin/sss');
}

/** POST /admin/sss/:id/sil */
async function adminDeleteFaq(req, res) {
  const faq = await findFaqOr404(req.params.id);
  await faq.destroy();

  setFlash(req, 'success', 'SSS kaydı silindi.');
  return res.redirect('/admin/sss');
}

module.exports = {
  listPublicFaqs,
  adminListFaqs,
  adminNewFaqPage,
  adminCreateFaq,
  adminEditFaqPage,
  adminUpdateFaq,
  adminToggleFaqActive,
  adminDeleteFaq,
};
