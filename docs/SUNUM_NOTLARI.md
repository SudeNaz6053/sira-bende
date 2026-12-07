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

## Gün 2 — Tasarım sistemi ("Yapboz"), oturum, kayıt/giriş/çıkış ve CSRF (7 Aralık 2026)

- **Soru: Oturum (session) yönetimini nasıl kurdunuz? Session içinde hangi verileri tutuyorsunuz ve neden?**
  - **Cevap:** `express-session` kullandık. Cookie adını varsayılan `connect.sid` yerine `sb.sid` yaptık; `httpOnly: true` (tarayıcı JavaScript'i `document.cookie` ile okuyamaz, XSS ile çalınamaz), `sameSite: 'lax'`, `maxAge: 2 saat`, `resave: false` ve `saveUninitialized: false` ayarlarını verdik. Geliştirmede HTTP üzerinde çalıştığımız için `secure: false` ve varsayılan `MemoryStore` kullanılıyor; canlı (HTTPS) ortamda `secure: true` ve Redis/MySQL gibi kalıcı bir session deposuna geçilir. Veri sızıntısı yüzeyini küçültmek için session'da **yalnızca** `userId`, `role` ve `name` tutulur; şifre özeti veya e-posta tutulmaz.
- **Soru: Giriş ve kayıt sonrasında neden `req.session.regenerate()` çağırıyorsunuz?**
  - **Cevap:** **Oturum sabitleme (Session Fixation)** saldırısını önlemek için. Saldırgan giriş öncesi bildiği bir oturum kimliğini kurbana kullandırmaya çalışsa bile, kullanıcı giriş yaptığında `regenerate()` eski oturum kimliğini iptal edip yepyeni bir `sb.sid` üretir.
- **Soru: CSRF koruması nasıl çalışıyor? Middleware sırası neden önemli ve `csurf` paketinin durumu nedir?**
  - **Cevap:** `app.js` içinde sıra `body okuyucular → cookie-parser → express-session → csurf({ cookie: false }) → locals → rotalar` şeklindedir. `cookie: false` verdiğimiz için CSRF gizli anahtarı ayrı bir cookie'de değil, doğrudan sunucudaki session içinde saklanır; bu yüzden `session` mutlaka `csurf`'ten önce çalışmalıdır. `locals` katmanı `res.locals.csrfToken = req.csrfToken()` ile her EJS formuna gizli `_csrf` alanını gönderir. Token eksik veya geçersizse `EBADCSRFTOKEN` hatası merkezi `errorHandler` tarafından yakalanır ve sunucu detayı sızdırmadan **403** sayfasına düşer. `csurf@1.11.0` paketinin bakımının durmuş olması (`deprecated`) dokümanlarımızda **bilinen risk** olarak kayıtlıdır; `sameSite: 'lax'`, `httpOnly` ve `helmet` CSP ile desteklenmiştir.
- **Soru: Çıkış işlemini neden `<a href="/cikis">` (GET) ile değil de POST formuyla yaptınız?**
  - **Cevap:** GET istekleri durum değiştirmemelidir ve CSRF korumasından muaftır. Çıkış GET olsaydı başka bir sitedeki `<img src="http://localhost:3000/cikis">` etiketi bile kullanıcının oturumunu düşürebilirdi. Bu yüzden çıkış yalnızca CSRF token'lı `POST /cikis` ile çalışır, `req.session.destroy()` ve `res.clearCookie('sb.sid')` çağrılır.
- **Soru: Kaba kuvvet (brute-force) ve kullanıcı sızdırma (user enumeration) saldırılarına karşı girişte ne yaptınız?**
  - **Cevap:** `POST /giris` rotasına `express-rate-limit` ile **15 dakikada en fazla 10 deneme** sınırı koyduk; 11. denemede **429** durum kodu ve Türkçe uyarı döner. Ayrıca e-posta sistemde hiç kayıtlı olmasa da şifre yanlış olsa da birebir aynı **"E-posta veya şifre hatalı."** mesajını veriyoruz ve kullanıcı bulunamadığında bile modül yüklenirken üretilen sahte bir bcrypt hash'iyle `await bcrypt.compare` çalıştırarak yanıt sürelerini eşitliyoruz (**zamanlama saldırısı / timing attack önlemi**).
- **Soru: Girişten sonra kullanıcının kaldığı sayfaya dönmesini sağlayan `?url=` parametresinde ne tür bir güvenlik açığı olabilirdi, nasıl kapattınız?**
  - **Cevap:** Doğrulanmazsa saldırgan `/giris?url=https://sahtesite.com` veya `/giris?url=//google.com` linki göndererek girişten hemen sonra kullanıcıyı dış siteye yönlendirebilir (**Open Redirect**). `server/utils/safeRedirect.js` yardımcımız yalnızca `/` ile başlayan, `//` ve `/\` ile başlamayan ve `:` içermeyen uygulama içi adreslere izin verir; aksi durumda güvenli biçimde `/` ana sayfasına yönlendirir.
- **Soru: Kayıtta şifreyi nasıl saklıyorsunuz ve birisi form verisine gizlice `role=admin` eklerse admin olabilir mi?**
  - **Cevap:** Şifreyi `await bcrypt.hash(password, 12)` ile **asenkron** olarak hash'liyoruz; Node.js'in tek iş parçacığını (event loop) kilitlememek için `hashSync` kullanmıyoruz. Ayrıca `User.create(req.body)` yazmıyoruz (**Mass Assignment koruması**); yalnızca doğrulanan ad, e-posta ve hash'lenmiş şifreyi seçip `role: 'user'` değerini sunucuda sabit atıyoruz. Body'den gelen `role` veya `id` alanları tamamen yok sayılır.
- **Soru: EJS şablonlarında ve Helmet CSP'de XSS'i nasıl engelliyorsunuz?**
  - **Cevap:** Kullanıcıdan gelen tüm verileri EJS'de yalnızca otomatik HTML escape yapan `<%= %>` etiketiyle basıyoruz. Helmet CSP'de `'unsafe-inline'` kapalıdır; hiçbir şablonda satır içi `<script>`, `onclick=` veya `style=""` kullanılmaz, tüm JS dosyaları `public/js/` altındadır.

## Gün 3 — Çalışma alanı, görevler, puan + yeni DB alanları
_Henüz yapılmadı._

## Gün 4 — Ana sayfa (dashboard), ziyaretçi sayacı, çevrimiçi sayısı, site haritası
_Henüz yapılmadı._

## Gün 5 — Duyurular ve SSS
_Henüz yapılmadı._

## Gün 6 — Galeri ve profil fotoğrafı
_Henüz yapılmadı._

## Gün 7 — Soru-Cevap
_Henüz yapılmadı._

## Gün 8 — Admin paneli
_Henüz yapılmadı._

## Gün 9 — Ek özellikler (Görev Havuzu, arama, bildirim zili, rozetler, takvim)
_Henüz yapılmadı._

## Genel sorular (taslak)

- **Neden session, JWT değil?** Sayfalar sunucuda üretildiği için oturum sunucuda tutulur; tarayıcıda yalnızca HttpOnly session cookie'si vardır. "Token isteri" CSRF token'ı ile karşılanır.
- **CSRF nedir, nasıl korunuyorsunuz?** Tarayıcı cookie'yi otomatik gönderdiği için başka bir site adımıza form gönderebilir. Her formda gizli `_csrf` alanı vardır; `csurf` bunu session'daki anahtarla doğrular. Token'sız istek 403 alır.
- **Neden `sync({ alter: true })`?** Derste gösterilen yöntem; tablolar modellerden oluşur. Sunucu açılışında değil, `npm run db:sync` ile elle çalıştırılır; çünkü `alter` tabloyu değiştirir ve veri kaybı riski taşır.
- **`csurf` neden deprecated ama kullanıyorsunuz?** Bilinen risktir (V38); `sameSite: lax` cookie, helmet ve `npm audit` ile azaltıldı. Gerçek üründe bakımı süren bir çözüme geçilir.
