# SUNUM NOTLARI — Olası hoca soruları ve cevapları

Bu dosya her günün sonunda güncellenir (V47). Ajan, o gün yazılan kodu dosya dosya basit Türkçeyle anlatır ve buraya "olası hoca soruları ve cevapları" ekler. Sunumda kodla ilgili sorulara hazırlanmak içindir.

## Gün 0 — Altyapı (Faz 0, tamamlandı)

*Bu bölüm Gün 1'in sonunda, o güne ait notlarla birlikte genişletilecek.*

## Gün 1 — Veritabanı
_Henüz yapılmadı._

## Gün 2 — Giriş, kayıt, çıkış ve EJS iskeleti
_Henüz yapılmadı._

## Gün 3 — Ana sayfa, sayaçlar, çevrimiçi, tema, site haritası
_Henüz yapılmadı._

## Gün 4 — Duyurular ve SSS
_Henüz yapılmadı._

## Gün 5 — Galeri
_Henüz yapılmadı._

## Gün 6 — Soru-Cevap
_Henüz yapılmadı._

## Gün 7 — Admin paneli
_Henüz yapılmadı._

## Gün 8 — Çalışma alanı, üye ekleme, görevler, puan
_Henüz yapılmadı._

## Genel sorular (taslak)

- **Neden session, JWT değil?** Sayfalar sunucuda üretildiği için oturum sunucuda tutulur; tarayıcıda yalnızca HttpOnly session cookie'si vardır. "Token isteri" CSRF token'ı ile karşılanır.
- **CSRF nedir, nasıl korunuyorsunuz?** Tarayıcı cookie'yi otomatik gönderdiği için başka bir site adımıza form gönderebilir. Her formda gizli `_csrf` alanı vardır; `csurf` bunu session'daki anahtarla doğrular. Token'sız istek 403 alır.
- **Neden `sync({ alter: true })`?** Derste gösterilen yöntem; tablolar modellerden oluşur. Sunucu açılışında değil, `npm run db:sync` ile elle çalıştırılır; çünkü `alter` tabloyu değiştirir ve veri kaybı riski taşır.
- **`csurf` neden deprecated ama kullanıyorsunuz?** Bilinen risktir (V38); `sameSite: lax` cookie, helmet ve `npm audit` ile azaltıldı. Gerçek üründe bakımı süren bir çözüme geçilir.
