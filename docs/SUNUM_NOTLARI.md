# SUNUM NOTLARI — Olası hoca soruları ve cevapları

Bu dosya her günün sonunda güncellenir (V47). Ajan, o gün yazılan kodu dosya dosya basit Türkçeyle anlatır ve buraya "olası hoca soruları ve cevapları" ekler. Sunumda kodla ilgili sorulara hazırlanmak içindir.

## Gün 0 — Altyapı (Faz 0, tamamlandı)

- **Soru: Uygulama başlarken `.env` içindeki bir bilgi eksikse ne oluyor, şifreler loglara düşebilir mi?**
  - **Cevap:** `server/app.js` ve `server/config/database.js` açılışta zorunlu ortam değişkenlerini kontrol eder. Eksik varsa değeri değil **yalnızca eksik değişkenin adını** yazarak uygulamayı güvenli biçimde durdurur; koda yedek şifre (`|| '1234'`) yazılmaz.
- **Soru: Sunucu neden `0.0.0.0` yerine `127.0.0.1` dinliyor?**
  - **Cevap:** Geliştirme ortamında sunucunun aynı Wi-Fi/ağdaki diğer cihazlara açık kalmaması için `app.listen(PORT, '127.0.0.1')` kullanıldı; yalnızca bu bilgisayardan erişilebilir.
- **Soru: `app.disable('x-powered-by')` satırı ne işe yarıyor?**
  - **Cevap:** Express varsayılan olarak her HTTP yanıtına `X-Powered-By: Express` başlığı ekler. Saldırganlara hangi altyapıyı kullandığımızı ilan etmemek için kapattık.

## Gün 1 — Veritabanı (tamamlandı — 6 Aralık 2026)

- **Soru: Neden ham SQL yerine Sequelize ORM kullandınız? SQL Injection'ı nasıl engelliyorsunuz?**
  - **Cevap:** Sequelize model metotları (`findOne`, `findAll`, `create`, `bulkCreate`) kullanıcıdan gelen verileri SQL metnine birleştirmez; arka planda `mysql2` üzerinden parametreli sorgu (prepared statement) olarak gönderir. Böylece SQL Injection engellenir.
- **Soru: Bir kullanıcı nasıl bir çalışma alanında "kurucu" iken başka bir alanda normal "üye" olabiliyor?**
  - **Cevap:** Çalışma alanı rolünü `users` tablosuna koymadık. `users` tablosunda yalnızca platform rolü (`user` veya `admin`) var. Çalışma alanı rolleri (`kurucu`, `yonetici`, `uye`) `workspace_members` ara tablosunda tutuluyor. Ayrıca `(user_id, workspace_id)` birleşik `UNIQUE` indeksiyle aynı kişinin aynı alana iki kez eklenmesi veritabanı seviyesinde engellendi.
- **Soru: Kullanıcıların puanları ve görevlerin "Gecikti" durumu neden ayrı bir tabloda veya sütunda tutulmuyor?**
  - **Cevap:** Veri tutarsızlığını önlemek için (normalizasyon). Puanlar `tasks` tablosunda `status = 'tamamlandi'` olan görevlerin zorluk katsayılarından (`kolay: 5`, `orta: 10`, `zor: 20`, `cok_zor: 30`) çalışma alanı bazında hesaplanır. "Gecikti" durumu da tamamlanmamış ve `due_date` tarihi geçmiş görevler için sayfa gösterilirken dinamik hesaplanır.
- **Soru: Bir sorguda yanlışlıkla kullanıcının `password_hash` alanının arayüze gitmesini nasıl önlediniz?**
  - **Cevap:** `User` modelinde `defaultScope` tanımlayarak `passwordHash` sütununu varsayılan olarak tüm sorgulardan hariç tuttuk (`exclude`). Yalnızca giriş ve şifre değiştirme doğrulamasında `User.scope('withPassword')` ile açıkça istendiğinde okunur.
- **Soru: `tasks` tablosunda neden `workspace_id` için `ON DELETE CASCADE`, `assigned_to` ve `created_by` için `ON DELETE SET NULL` kullandınız?**
  - **Cevap:** Bir çalışma alanı silinirse içindeki görevlerin tek başına anlamı kalmaz (`CASCADE`). Ancak bir kullanıcı silinirse çalışma alanının geçmiş görev kayıtları kaybolmamalıdır; görev korunur, yalnızca atanan/oluşturan alanı boşalır (`SET NULL`). Normal akışta ise kullanıcı silinmez, admin tarafından `is_active = false` yapılarak pasifleştirilir.
- **Soru: `sequelize.sync({ alter: true })` neden `app.js` içinde her sunucu açılışında çalışmıyor da `npm run db:sync` ile ayrı çalıştırılıyor?**
  - **Cevap:** `alter: true` tabloları modele uydurmak için `ALTER TABLE` çalıştırır; sütun daralmalarında veri kaybı riski taşır ve her yeniden başlatmada gereksiz şema sorgusu yapar. Bu yüzden yalnızca geliştirme aşamasında şema değiştiğinde `server/scripts/sync.js` üzerinden kontrollü çalıştırılır. Ayrıca MySQL'de `alter: true` tekrarlandığında `Too many keys` hatası oluşmaması için tüm `UNIQUE` kısıtlarını isimlendirilmiş `indexes` dizisiyle tanımladık.
- **Soru: `seed.js` içinde şifreleri neden `bcryptjs` ile elle hash'lediniz ve neden `hashSync` kullanmadınız?**
  - **Cevap:** `bulkCreate` toplu ekleme yaptığı için tekil model kancalarını (`beforeCreate`) varsayılan olarak çalıştırmaz; bu yüzden şifreleri `await bcrypt.hash(parola, 10)` ile önceden hash'leyip verdik. Node.js tek iş parçacıklı (single-threaded) olduğu için olay döngüsünü bloklamamak adına senkron `hashSync` yerine asenkron `await bcrypt.hash` kullandık. Tüm seed adımlarını da yarım veri kalmaması için `sequelize.transaction()` içine aldık.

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
