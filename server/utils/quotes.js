'use strict';

/**
 * Günlük değişen 10 adet kısa, özgün Türkçe motivasyon cümlesi (Gün 4 B1).
 * Gerçek kişilere atfedilen alıntılar kullanılmaz.
 */
const DAILY_QUOTES = Object.freeze([
  'Paylaşılan her küçük görev, büyük hedefleri hafifletir.',
  'Bugün tamamladığın tek bir parça, bütün tabloyu aydınlatır.',
  'Düzenli adımlar, son dakika telaşından her zaman daha güçlüdür.',
  'Sorumluluk dengelendiğinde ekip yorulmaz, birlikte hızlanır.',
  'Büyük planlar, zamanında bitirilen sade işlerle gerçeğe dönüşür.',
  'Her üye kendi parçasını koyduğunda yapboz kendiliğinden tamamlanır.',
  'Ertelemediğin her görev, yarına bıraktığın bir rahatlıktır.',
  'Uyumlu bir ekipte yük bölünür, başarı çoğalır.',
  'Küçük bir başlangıç, günün geri kalanına ritim kazandırır.',
  'Adil iş bölümü, birlikte üretmenin en sağlam temelidir.',
]);

const ISTANBUL_TZ = 'Europe/Istanbul';

/**
 * Verilen tarihe (Europe/Istanbul gününe) göre deterministik olarak günün sözünü döner.
 */
function getDailyQuote(referenceDate = new Date()) {
  const dateObj =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate
      : new Date();

  const dateStr = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: ISTANBUL_TZ,
  }).format(dateObj);

  // YYYY-MM-DD rakamlarından basit deterministik gün anahtarı
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const dayNumber =
    (Number(yearStr) || 2026) * 372 +
    (Number(monthStr) || 1) * 31 +
    (Number(dayStr) || 1);

  const index = Math.abs(dayNumber) % DAILY_QUOTES.length;
  return DAILY_QUOTES[index];
}

module.exports = {
  DAILY_QUOTES,
  getDailyQuote,
};
