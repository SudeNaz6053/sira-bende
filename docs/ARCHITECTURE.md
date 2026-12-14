# ARCHITECTURE — Sıra Bende

> **Güncelleme (5 Aralık 2026, V34-V49):** Mimari, sunucu taraflı sayfa üreten **MVC** yapısına çevrildi (EJS + express-session + csurf). JWT, csrf-csrf, sequelize-cli, migration, JSON API ve ayrı `client/` klasörü geçersizdir.

## 0. Mevcut kod durumu

- **Yapıldı (Faz 0):** Git deposu, `.gitignore`, 16 paketlik ilk kurulum, `.env`, `server/app.js` (minimal: zorunlu değişken kontrolü, `GET /` test ucu, `127.0.0.1` dinleme) ve ilk commit.
- **Henüz yok:** Veritabanı bağlantısı, model, controller, route, view, `public/`. Paket değişikliği (jsonwebtoken, csrf-csrf ve sequelize-cli kaldırma; express-session, csurf ve ejs kurma) **henüz yapılmadı**; 1. günde onayla yapılacak.
- Dosya, klasör veya paket olduğu varsayılmamalıdır; doğrulanır.

## 1. Genel mimari

```
Tarayıcı (EJS ile üretilmiş HTML + Bootstrap 5 + az miktarda Vanilla JS)
   │  GET: sayfa     POST: form (gizli _csrf alanı)
   ▼
Express sunucusu (tek süreç, 127.0.0.1:PORT)
   helmet → cookie-parser → express-session → body okuyucular
   → visitorTracker → res.locals middleware'i → csurf (session'dan sonra)
   → routes → [isAuth / isAdmin / workspaceAccess] → validator → controller
   → Sequelize model → MySQL (sira_bende)
   ├─ Statik: /static (public: css, js, img) ve /uploads (uploads/public)
   ├─ Görünümler: server/views (EJS)
   └─ errorHandler (merkezi) + 404 sayfası
```

- Frontend ve backend tek sunucudur. Sayfalar sunucuda EJS ile üretilir, bu yüzden CORS gerekmez (`cors` paketinin kaldırılması 1. günde onaya sunulacak, V36).
- Sunucu yalnızca `127.0.0.1` dinler (V32).
- Statik dosyalar `/static` sanal yolundan, yüklenen dosyalar `/uploads` sanal yolundan sunulur; gerçek klasör yapısı adreste görünmez (V56).
- **Middleware sırası önemlidir:** `body okuyucular → cookie-parser → express-session → csurf → locals → rotalar`. `express-session` `csurf`'ten **önce** gelir; çünkü `csurf` gizli anahtarı session'da saklar.
- **Korumalı rota bağlama kuralı (çift katman):** `server/app.js` içindeki "Rotalar" bölümünde en başta korumalı önek bloğu (`isAuth` ile `/profil`, `/ayarlar`, `/calisma-alanlari`, `/gorevlerim`, `/gorev-havuzu`, `/takvim` ve `isAuth + isAdmin` ile `/admin`) yer alır. **Yeni korumalı rotalar her zaman bu koruma bloğundan SONRA bağlanır ve kendi router'ında da `isAuth` / `isAdmin` kullanır (çift katman).**

## 2. MVC katmanları

| Katman | Klasör | Sorumluluk |
|---|---|---|
| Model (M) | `server/models` | Sequelize modelleri, `validate` kuralları ve `index.js` içindeki ilişkiler |
| View (V) | `server/views` | EJS şablonları: `layout`, `partials/`, sayfalar |
| Controller (C) | `server/controllers` | İsteği alır, modeli kullanır, `res.render` veya `res.redirect` yapar. İş kuralları (yetki, durum geçişi, puan) küçük yardımcı fonksiyonlarla veya controller'da yazılır; ayrı bir `services` katmanı yoktur |
| Routes | `server/routes` | Adres + middleware zinciri + controller eşlemesi. İş kuralı içermez |
| Middleware | `server/middleware` | `isAuth`, `isAdmin`, `workspaceAccess`, `visitorTracker`, `locals`, `rateLimiters`, `upload`, `validate`, `errorHandler`, `csrf` |
| Validators | `server/validators` | `express-validator` kural setleri |
| Utils | `server/utils` | `AppError`, `slug`, `flash`, `fileSignature` (magic bytes) |
| Config | `server/config` | `database.js` (Sequelize örneği) |
| Scripts | `server/scripts` | `sync.js` (`npm run db:sync`), `seed.js` (`npm run db:seed`) |

## 3. Hedef klasör ağacı

Durum: **[VAR]** oluşturuldu, **[YOK]** henüz yok.

```
sira-bende/
├── .env                      [VAR]  commit EDİLMEZ
├── .env.example              [VAR]
├── .gitignore                [VAR]
├── package.json              [VAR]
├── README.md                 [YOK]
├── docs/                     [VAR]  proje hafızası + SUNUM_NOTLARI.md
├── public/                   [YOK]  statik dosyalar
│   ├── css/ (main.css)
│   ├── js/ (theme.js, gallery.js, ...)  satır içi script yok (CSP)
│   └── img/
├── uploads/                  [VAR]  commit EDİLMEZ
│   └── public/ (gallery/, announcements/)
└── server/
    ├── app.js                [VAR]  minimal; session, EJS, csurf vb. sonra eklenecek
    ├── config/database.js    [YOK]
    ├── models/               [YOK]  index.js + 11 model
    ├── controllers/          [YOK]
    ├── routes/               [YOK]
    ├── middleware/           [YOK]
    ├── validators/           [YOK]
    ├── utils/                [YOK]
    ├── scripts/ (sync.js, seed.js)  [YOK]
    └── views/                [YOK]
        ├── layout, partials/ (head, navbar, footer, toast, ...)
        ├── pages: index, giris, kayit, profil, duyurular, galeri, sorular, ...
        ├── admin/
        └── errors/ (403, 404, 500)
```

**Temizlendi (6 Aralık 2026, Gün 1 hazırlık):** eski planın boş klasörleri `client/` (tamamı), `server/services`, `server/jobs`, `server/migrations`, `server/seeders`, dosya `.sequelizerc` ve `uploads/private`, `uploads/public/avatars` silindi (`server/config` korundu).

Not: `server/app.js` bugün `public/` ve `views/` olmadan çalışır; EJS ve session eklenince genişler.

## 4. Paketler

**Kurulu paketler (14 + 1 dev):**

| Paket | Ne işe yarar |
|---|---|
| express (5.3.0) | HTTP sunucusu, yönlendirme, `res.render` |
| sequelize (6.37.8), mysql2 (3.24.6) | ORM ve MySQL sürücüsü |
| dotenv (18.0.10) | `.env` dosyasını `process.env`'e yükler |
| ejs (7.0.2) | Sunucu taraflı HTML şablon motoru |
| express-session (1.19.0) | Sunucu taraflı oturum yönetimi |
| csurf (1.11.0) | Session tabanlı CSRF koruması (**deprecated**, bilinen risk — V38) |
| bcryptjs (3.0.3) | Şifre hash'leme (async) |
| cookie-parser (1.4.7) | Cookie okuma (`visitor_id`) |
| helmet (8.3.0) | Güvenlik başlıkları (CSP dahil) |
| express-rate-limit (8.7.5) | Giriş/kayıt ve yükleme sınırı |
| express-validator (7.3.2) | Girdi doğrulama |
| multer (2.5.0) | Dosya yükleme (`memoryStorage`) |
| slugify (1.6.9) | Slug üretimi |
| nodemon (3.1.14, dev) | Dosya değişince yeniden başlatır |

**Kaldırılan paketler (6 Aralık 2026):** `jsonwebtoken`, `csrf-csrf`, `sequelize-cli`, `cors`.

**npm script'leri (hedef):**
```json
{
  "start": "node server/app.js",
  "dev": "nodemon server/app.js",
  "db:sync": "node server/scripts/sync.js",
  "db:seed": "node server/scripts/seed.js"
}
```

## 5. Oturum ve kimlik doğrulama akışı

1. **Kayıt:** `bcryptjs` ile hash (salt rounds 10), e-posta küçük harfe çevrilir ve benzersizdir. Kayıttan sonra giriş sayfasına yönlendirilir.
2. **Giriş:** E-posta ve parola doğrulanır; hesap `is_active` olmalıdır. Başarılıysa `req.session.regenerate()` ile yeni oturum açılır ve **yalnızca** `userId`, `role`, `name` yazılır (V36). `?url=` varsa (yalnızca `/` ile başlayan adres) oraya, yoksa `/` adresine yönlendirilir.
3. **`isAuth`:** `req.session.userId` yoksa `/giris?url=<istenen adres>` yönlendirmesi yapar. Varsa kullanıcının hâlâ `is_active` olduğunu veritabanından doğrular; pasifse oturumu yok edip girişe yollar.
4. **`isAdmin`:** `req.session.role === 'admin'` değilse **403**.
5. **Çıkış:** `POST /cikis` → `req.session.destroy()` ve session cookie'si temizlenir.
6. **Session deposu:** Varsayılan `MemoryStore`. Sunucu yeniden başlayınca (nodemon dahil) oturumlar düşer; geliştirme ve sunum için kabul edilmiştir. Sunum sırasında sunucu yeniden başlatılmaz.
7. **Cookie:** `sid`, `httpOnly`, `sameSite: 'lax'`, `secure: COOKIE_SECURE === 'true'`, süre 1 gün. `SESSION_SECRET` zorunludur.

## 6. CSRF akışı (`csurf`)

- `csurf`, `express-session`'dan **sonra** kurulur; gizli anahtar session'dadır.
- Controller, şablona `csrfToken` verir (`res.locals.csrfToken = req.csrfToken()`); her formda `<input type="hidden" name="_csrf" value="<%= csrfToken %>">` bulunur.
- Token yoksa veya yanlışsa sunucu **403** döner (sunumda gösterilecek).
- **Multipart formlar:** multer gövdeyi `csurf`'ten önce çözmelidir; bu yüzden yükleme rotalarında sıra `isAuth/isAdmin → upload → csurf → validator → controller` olur. Genel `csurf` middleware'i multipart istekleri atlar, rota içindeki `csurf` onları kontrol eder. Yeni bir yükleme rotası yazılırken bu sıranın izlendiği kontrol listesinde (`SECURITY.md` §17) vardır.

## 7. Ziyaretçi ve çevrimiçi takibi (V45)

`visitorTracker` middleware'i yalnızca sayfa isteklerinde çalışır (`/static`, `/uploads` ve `favicon` hariç):
1. `visitor_id` cookie'si yoksa `crypto.randomUUID()` ile üretir (1 yıl, `httpOnly`, `sameSite: 'lax'`).
2. `visitor_logs`'a `(visitor_id, bugünün tarihi)` kaydı atar; aynı gün ikinci kez eklenmez (`findOrCreate`).
3. `user_sessions`'ta bu `visitor_id`'nin satırını bulur veya oluşturur; `last_seen_at`'i şimdi yapar ve `user_id`'yi (girişliyse) yazar.

`res.locals` middleware'i her sayfa için şunları hazırlar: `currentUser`, `flash` (toast mesajı), `csrfToken`, `stats` (bugünkü ziyaretçi, toplam ziyaretçi, çevrimiçi toplam/üye/misafir). Çevrimiçi = `last_seen_at` son 5 dakikada.

## 8. Önemli teknik ayrıntılar

- **Express 5:** async hatalar `errorHandler`'a otomatik ulaşır. Joker rota yazmak yerine en sonda `app.use(...)` ile 404 yakalanır.
- **Flash (toast):** `req.session.flash = { type, message }` yazılır; `res.locals` middleware'i onu şablona taşır ve session'dan siler.
- **EJS:** Kullanıcı verisi **yalnızca** `<%= %>` (escape'li) ile yazılır; `<%- %>` yalnızca güvenli, sabit parçalar (partial include) için kullanılır.
- **Slug:** `slugify(text, { lower: true, strict: true, locale: 'tr' })`; çakışmada `-2`, `-3`. Başlık değişse slug sabit kalır. Duyuru, çalışma alanı ve soru slug'ları benzersizdir.
- **Puan:** Tamamlanan görevlerin zorluğundan hesaplanır (V43); tablo yoktur.
- **Gecikti:** Sayfa gösterilirken hesaplanır (`status != 'tamamlandi' && dueDate < now`).
- **Saat dilimi:** `Europe/Istanbul`, Sequelize `timezone: '+03:00'`.
- **Multer:** Görseller jpeg, png, webp; en fazla 5 MB; `memoryStorage`; magic bytes kontrolü; rastgele dosya adı.
- **Helmet CSP:** Yalnızca kendi origin'imiz ve Bootstrap/Bootstrap Icons CDN'leri. Satır içi script ve `onclick=` kullanılmaz.

## 9. Açık hatalar ve bilinen sorunlar

| # | Konu | Durum |
|---|---|---|
| R1 | `csrf-csrf` yapılandırma farkı | **Geçersiz** (paket kalkıyor) |
| R2 | Windows'ta `mysql` komutunun PATH'te olmaması | Çözüldü (0.1) |
| R3 | `sequelize-cli` ilk listede yoktu | **Geçersiz** (paket kalkıyor) |
| R4 | Express 5 fark notu | Bilinen: async hatalar otomatik yakalanır, joker rota sözdizimi değişti |
| R5 | dotenv mesajı | **Çözüldü**: `quiet: true` |
| R6 | `csurf@1.11.0` bakımı bırakılmış (V38) | Bilinen risk (`deprecated`); `sameSite: lax` + `helmet` ile azaltıldı |
| R7 | `express-session` `MemoryStore` | Bilinen: yeniden başlatmada oturumlar düşer |
| R8 | `sync({alter:true})` yinelenen indeks / veri kaybı riski (V37) | Bilinen risk; yalnızca elle, geliştirmede |
| R9 | npm audit: `6 vulnerabilities (2 low, 4 moderate)` (V31, V38) | Kabul edildi (`npm audit fix --force` çalıştırılmadı); S.4'te yeniden kontrol edilecek |

## 10. Kurulu sürümler (güncel — 6 Aralık 2026)

| Tür | Paket ve sürüm |
|---|---|
| prod | express 5.3.0, ejs 7.0.2, express-session 1.19.0, csurf 1.11.0, sequelize 6.37.8, mysql2 3.24.6, dotenv 18.0.10, bcryptjs 3.0.3, cookie-parser 1.4.7, helmet 8.3.0, express-rate-limit 8.7.5, express-validator 7.3.2, multer 2.5.0, slugify 1.6.9 |
| dev | nodemon 3.1.14 |
