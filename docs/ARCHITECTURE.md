# ARCHITECTURE — Sıra Bende

## 0. Mevcut kod durumu

> **Henüz kod yazılmadı; proje sıfırdan kurulacak.**
>
> - Kullanıcıya kurulum adımları anlatıldı (Node.js, MySQL, paketler, klasörler, `app.js`, `.env`, `.gitignore`), ancak bunların yapıldığı ve çalıştığı **doğrulanmadı**.
> - Dosya, klasör veya paket olduğu varsayılmamalıdır.
> - Açık hata kaydı yoktur, çünkü henüz bir şey çalıştırılmadı.
> - Hazır olan tek teknik çıktı, revize edilmiş ER diyagramıdır (`docs/DATABASE.md`).

## 1. Genel mimari

```
Tarayıcı (HTML + Bootstrap 5 + Vanilla JS)
   │  fetch('/api/...', { credentials: 'include', headers: { 'X-CSRF-Token': ... } })
   ▼
Express sunucusu (tek süreç, tek port)
   ├─ Statik dosyalar: client/  (sayfalar, css, js, assets)
   ├─ Herkese açık yüklemeler: uploads/public  → /uploads/public/...
   ├─ Sayfa rotaları: /, /duyurular/:slug, /site-haritasi, /sitemap.xml ...
   ├─ REST API: /api/*
   │    helmet → cors → json/urlencoded → cookie-parser → visitorTracker
   │    → rateLimiter → csrfProtection (state değiştiren isteklerde)
   │    → authenticate → authorize (platform rolü / çalışma alanı rolü)
   │    → validator → controller → service → Sequelize model
   ├─ Zamanlanmış iş: jobs/taskScheduler.js (setInterval, 5 dakikada bir)
   └─ errorHandler (merkezi)
   ▼
MySQL (sira_bende)
```

- Frontend ve backend aynı origin'den sunulur. Bu sayede cookie ve CSRF ayarları basit kalır, CORS yalnızca geliştirme için tanımlanır.
- Sayfalar statik HTML'dir; veriler JavaScript ile `/api` üzerinden çekilir. Slug'lı sayfalarda (`/duyurular/:slug` gibi) Express ilgili HTML şablon dosyasını döner, sayfadaki JavaScript adres çubuğundaki slug ile veriyi çeker.

## 2. Katmanlar

| Katman | Klasör | Sorumluluk |
|---|---|---|
| Routes | `server/routes` | Adres + middleware zinciri + controller eşlemesi. İş kuralı içermez. |
| Middleware | `server/middleware` | Kimlik doğrulama, yetkilendirme, CSRF, rate limit, ziyaretçi takibi, upload, doğrulama sonucu, hata yönetimi |
| Validators | `server/validators` | `express-validator` kural setleri |
| Controllers | `server/controllers` | İsteği okur, servisi çağırır, standart formatta yanıt döner |
| Services | `server/services` | İş kuralları (puan, ceza, durum geçişi, yetki hesabı). Transaction burada açılır. |
| Models | `server/models` | Sequelize modelleri ve ilişkileri |
| Migrations / Seeders | `server/migrations`, `server/seeders` | Şema ve demo verisi |
| Jobs | `server/jobs` | Periyodik kontroller |
| Config | `server/config` | Veritabanı ve ortam ayarları |
| Utils | `server/utils` | `AppError`, `slug` üretici, yanıt yardımcıları, sabitler |

## 3. Hedef klasör ve dosya ağacı

Durum etiketleri: **[YOK]** henüz oluşturulmadı. Kod yazılmadığı için şu an tüm dosyalar [YOK] durumundadır.

```
sira-bende/
├── .sequelizerc                    # sequelize-cli'ye server/ altındaki klasörleri gösterir
├── .env                            # commit EDİLMEZ
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── docs/                           # proje hafızası (bu dokümanlar)
├── client/
│   ├── index.html                  # hibrit ana sayfa
│   ├── pages/
│   │   ├── login.html, register.html
│   │   ├── dashboard.html, profile.html, notifications.html
│   │   ├── workspaces.html          # çalışma alanlarım + oluştur + katıl
│   │   ├── workspace.html           # 10 sekmeli iç sayfa (?w=slug)
│   │   ├── task.html                # görev detayı (?id=)
│   │   ├── announcements.html, announcement.html
│   │   ├── question.html            # Q&A detayı
│   │   ├── join.html                # davet bağlantısı karşılama (/katil/:code)
│   │   ├── sitemap.html
│   │   ├── admin/ (index.html, users.html, workspaces.html, announcements.html,
│   │   │          faqs.html, gallery.html, moderation.html, stats.html)
│   │   └── errors/ (403.html, 404.html, 500.html)
│   ├── css/ (main.css, theme.css)
│   ├── js/
│   │   ├── api.js                  # fetch sarmalayıcı: CSRF header, JSON, hata yakalama
│   │   ├── auth.js                 # oturum durumu, navbar
│   │   ├── storage.js              # LocalStorage yardımcıları (sb_ önekli anahtarlar)
│   │   ├── presence.js             # 60 sn heartbeat + footer sayaçları
│   │   ├── notifications.js        # 30 sn okunmamış sayısı
│   │   ├── ui.js                   # toast, boş liste, yükleniyor, escape
│   │   ├── filters.js              # görev arama ve filtreleme
│   │   ├── calendar.js             # FullCalendar entegrasyonu
│   │   └── pages/                  # her sayfanın kendi JS dosyası
│   └── assets/ (img/, icons/)
├── server/
│   ├── app.js                      # Express kurulumu, middleware sırası, listen
│   ├── config/
│   │   ├── config.js               # sequelize-cli için (dotenv okur)
│   │   └── database.js             # uygulamanın Sequelize örneği
│   ├── models/                     # index.js + 20 model (DATABASE.md)
│   ├── migrations/
│   ├── seeders/
│   ├── controllers/
│   ├── services/
│   ├── routes/                     # index.js + modül başına route dosyası
│   ├── middleware/
│   │   ├── authenticate.js         # JWT cookie → req.user (+ oturum iptal kontrolü)
│   │   ├── optionalAuth.js
│   │   ├── requireAdmin.js
│   │   ├── workspaceAccess.js      # üyelik + rol + yardımcı yönetici yetkisi
│   │   ├── csrf.js
│   │   ├── rateLimiters.js
│   │   ├── visitorTracker.js
│   │   ├── upload.js               # multer yapılandırmaları
│   │   ├── validate.js             # express-validator sonuçlarını toplar
│   │   └── errorHandler.js
│   ├── validators/
│   ├── jobs/taskScheduler.js
│   └── utils/ (AppError.js, slug.js, response.js, constants.js)
├── uploads/                        # commit EDİLMEZ
│   ├── public/ (avatars/, announcements/, gallery/)
│   └── private/ (workspace-covers/, workspace-gallery/, workspace-announcements/, task-attachments/)
└── tests/                          # Aşama 3
```

**Dosya erişimi:**
- `uploads/public` statik olarak sunulur.
- `uploads/private` statik olarak sunulmaz. Bu dosyalar `GET /api/files/:type/:id` ile, üyelik kontrolünden geçtikten sonra gönderilir.

### `.sequelizerc`

```js
const path = require('path');
module.exports = {
  config: path.resolve('server', 'config', 'config.js'),
  'models-path': path.resolve('server', 'models'),
  'migrations-path': path.resolve('server', 'migrations'),
  'seeders-path': path.resolve('server', 'seeders'),
};
```

## 4. Paketler

| Paket | Tür | Ne işe yarar |
|---|---|---|
| express | prod | HTTP sunucusu ve yönlendirme |
| sequelize | prod | ORM: tabloları JS sınıfı olarak kullanmak |
| mysql2 | prod | Sequelize'ın MySQL sürücüsü |
| dotenv | prod | `.env` dosyasını `process.env`'e yükler |
| bcryptjs | prod | Şifre hash'leme ve karşılaştırma |
| jsonwebtoken | prod | JWT üretme ve doğrulama |
| cookie-parser | prod | Cookie'leri `req.cookies` içine okur |
| cors | prod | Origin izinleri (geliştirmede) |
| helmet | prod | Güvenlik HTTP başlıkları |
| express-rate-limit | prod | Brute-force koruması |
| csrf-csrf | prod | CSRF koruması (double-submit). Yapılandırma, **kurulan sürümün README'sine** göre yapılmalıdır; sürümler arasında API değişebiliyor. |
| express-validator | prod | Girdi doğrulama ve temizleme |
| multer | prod | `multipart/form-data` dosya yükleme |
| slugify | prod | Başlıktan URL dostu adres üretme |
| nodemon | dev | Dosya değişince sunucuyu yeniden başlatır |
| sequelize-cli | dev | Migration ve seeder komutları. **Kullanıcıya verilen ilk paket listesinde yoktu; eklenmeli.** |

npm script'leri:

```json
{
  "start": "node server/app.js",
  "dev": "nodemon server/app.js",
  "db:migrate": "sequelize-cli db:migrate",
  "db:undo": "sequelize-cli db:migrate:undo",
  "db:seed": "sequelize-cli db:seed:all",
  "db:reset": "sequelize-cli db:migrate:undo:all && sequelize-cli db:migrate && sequelize-cli db:seed:all"
}
```

## 5. Kimlik doğrulama akışı

1. **Kayıt:** `bcryptjs` ile hash'lenir (salt rounds: 10). E-posta küçük harfe çevrilir ve benzersiz olmalıdır.
2. **Giriş:**
   - Şifre doğrulanır; hesap `is_active` olmalı ve silinmemiş olmalıdır.
   - JWT üretilir: `{ sub: userId, role: platform_role, jti }`, süre `JWT_EXPIRES_IN` (varsayılan `1d`).
   - `user_sessions` tablosuna `token_id = jti` ile bir kayıt yazılır.
   - Token `token` adlı cookie'ye konur: `httpOnly`, `sameSite: 'lax'`, production'da `secure`, `maxAge` token süresiyle aynı.
3. **`authenticate`:** Cookie'deki token doğrulanır, `jti` ile oturum bulunur. Oturum iptal edilmiş veya süresi dolmuşsa 401 döner. Kullanıcı pasifse 401 döner. Geçerliyse `req.user` doldurulur.
4. **Çıkış:** Oturum kaydına `revoked_at` yazılır ve cookie temizlenir.
5. **Şifre değişince** kullanıcının diğer oturumları iptal edilir.

## 6. CSRF akışı

- `csrf-csrf` double-submit cookie yöntemiyle çalışır.
- `GET /api/csrf-token` token döner; frontend `api.js` bu token'ı saklar.
- Bütün POST, PUT, PATCH ve DELETE isteklerine `X-CSRF-Token` header'ı eklenir.
- Token yoksa veya geçersizse sunucu **403** döner (bu sunumda gösterilecek).
- Giriş ve kayıt formları da CSRF korumalıdır. Giriş yapmamış ziyaretçi de token alabilir.
- Multer kullanan isteklerde token header'da gönderilir.

## 7. Ziyaretçi ve çevrimiçi takibi

- **`visitorTracker` middleware'i** sayfa isteklerinde çalışır; API ve statik dosya isteklerinde çalışmaz.
  - `visitor_id` cookie'si yoksa `crypto.randomUUID()` ile üretir (1 yıllık, httpOnly).
  - `visitor_logs` tablosuna `(visitor_id, visit_date)` kaydını upsert eder. Aynı gün ikinci kez sayılmaz.
- **Heartbeat:** `presence.js` her 60 saniyede `POST /api/presence/heartbeat` gönderir. Sunucu `user_sessions.last_seen_at` alanını günceller.
  - Misafir için `user_id` boş olan ve `visitor_id` ile tanınan bir kayıt kullanılır.
  - Giriş yapmış kullanıcı için oturum kaydı kullanılır.
- **Çevrimiçi sayısı:** Son 5 dakikada `last_seen_at` alanı güncellenmiş benzersiz `visitor_id` sayısıdır. Üye ve misafir olarak ayrı ayrı da gösterilir.
- **Herkese açık uç:** `GET /api/stats/public` → `{ todayVisitors, totalVisitors, onlineTotal, onlineMembers, onlineGuests }`.

## 8. Zamanlanmış iş (`server/jobs/taskScheduler.js`)

- Sunucu açılınca bir kez, sonra her 5 dakikada bir `setInterval` ile çalışır. Ek paket gerekmez.
- **Gecikme kontrolü:** `due_date < now` olan ve durumu `atandi` (atanmış kişisi olan), `kabul_edildi` veya `devam_ediyor` olan görevler:
  - Durumları `gecikti` yapılır.
  - Atanan kişiye ceza kaydı yazılır. `UNIQUE(task_id, user_id, type)` kuralı tekrar cezayı engeller.
  - İşlem geçmişine kayıt düşülür ve bildirim gönderilir.
- **Havuz görevi:** Havuzdaki görev kimse almadan gecikirse `gecikti` olur ama ceza kesilmez.
- **Yaklaşan teslim:** Son teslim tarihine 24 saatten az kalmış görevler için "teslim yaklaşıyor" bildirimi gönderilir; aynı görev için ikinci bildirim gönderilmez.
- **Güvenli tekrar:** Her işlem tekrar çalıştırılsa bile aynı sonucu verecek şekilde yazılır. Sunucu yeniden başlarsa sorun çıkmaz.

## 9. Önemli teknik ayrıntılar

- **Saat dilimi:** Uygulama Europe/Istanbul saatini kullanır. Sequelize'da `timezone: '+03:00'` ayarlanır, arayüzde tarihler `tr-TR` formatında gösterilir.
- **Görev havuzunda yarış durumu:** Üstlenme işlemi koşullu bir update ile yapılır:
  `UPDATE tasks SET assigned_to_user_id = :uid, status = 'kabul_edildi', accepted_at = NOW() WHERE id = :id AND assigned_to_user_id IS NULL AND assignment_type = 'havuz' AND status = 'atandi'`.
  Etkilenen satır sayısı 0 ise "Bu görev başkası tarafından alındı" hatası (409) döner.
- **Transaction:** Görev tamamlama ile puan kaydı, mazeret kabulü ile ters kayıt ve sahiplik devri tek transaction içinde yapılır.
- **Slug:**
  - `utils/slug.js` metni `slugify(text, { lower: true, strict: true, locale: 'tr' })` ile dönüştürür.
  - Slug zaten varsa sonuna `-2`, `-3` eklenir. Silinmiş kayıtların slug'ları da kontrol edilir.
  - Başlık değişse bile slug sabit kalır, böylece paylaşılmış linkler kırılmaz.
- **Multer sınırları:**
  - Görseller: jpeg, png ve webp, en fazla 5 MB.
  - Görev ekleri: görseller + pdf, docx, xlsx, txt, zip, en fazla 10 MB.
  - Dosya adı rastgele üretilir; orijinal ad veritabanında saklanır.
- **Rate limit:** Giriş ve kayıt için 15 dakikada 10 deneme; genel API için dakikada 300 istek.
- **Helmet CSP:** Kullanılan CDN'lere (Bootstrap, Bootstrap Icons, FullCalendar) izin verilmelidir; yoksa sayfalar yüklenmez.

## 10. Açık hatalar ve bilinen sorunlar

| # | Konu | Durum |
|---|---|---|
| — | Henüz kod yok, çalıştırılan bir şey yok | Kayıtlı hata yok |
| R1 | `csrf-csrf` sürümleri arasında yapılandırma farkı var (ör. oturum kimliği fonksiyonu) | Kurulumda README'ye bakılarak doğrulanacak (risk) |
| R2 | Windows'ta `mysql` komutunun terminalde tanınmama ihtimali (PATH) | Kurulum doğrulamasında kontrol edilecek (risk) |
| R3 | `sequelize-cli` ilk paket listesinde yoktu | **Çözüldü** (20 Kasım 2026, adım 0.3): `sequelize-cli@6.6.5` devDependency olarak kuruldu |
| R4 | Express 5 kullanılıyor (`express@5.3.0`); bu doküman başta Express 4 varsayımıyla yazıldı | Bilinen fark: async route ve middleware hataları `errorHandler`'a **otomatik** ulaşır. Joker yol sözdizimi değişti (`*` yerine adlandırılmış joker, ör. `/*splat`; 404 yedek rotası bu şekilde yazılacak, 2.1) |
| R5 | `dotenv@18` yükleme sırasında konsola bilgi mesajı basabilir | **Çözüldü** (21 Kasım 2026, adım 0.6): `quiet: true` kullanıldı, konsola hiçbir mesaj basılmıyor |

## Kurulu sürümler (adım 0.3, 20 Kasım 2026)

| Tür | Paket ve sürüm |
|---|---|
| prod | express 5.3.0, sequelize 6.37.8, mysql2 3.24.6, dotenv 18.0.10, bcryptjs 3.0.3, jsonwebtoken 9.0.3, cookie-parser 1.4.7, cors 2.8.6, helmet 8.3.0, express-rate-limit 8.7.5, csrf-csrf 4.1.0, express-validator 7.3.2, multer 2.5.0, slugify 1.6.9 |
| dev | nodemon 3.1.14, sequelize-cli 6.6.5 |

`csrf-csrf@4.1.0` yapılandırması (R1) 2.3'te kurulu sürümün README'sine göre yazılacak.
