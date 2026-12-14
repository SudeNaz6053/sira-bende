# SECURITY — Sıra Bende Güvenlik Kuralları

> **Güncelleme (5 Aralık 2026, V34-V49; 7 Aralık 2026, Gün 2):** Doküman session + `csurf` + EJS mimarisine göre yazılmıştır. **Durum:** Gün 1 (Sequelize parametreli sorgular, `defaultScope` ile `password_hash` gizleme, seed parolalarının `.env`'den okunması) ve Gün 2 (Helmet sıkı CSP, `express-session` `sb.sid`, `session.regenerate`, `csurf` `cookie: false`, `safeRedirect` açık yönlendirme engeli, `POST /giris` hız sınırı, `bcryptjs` async hash/compare, `isAuth`/`isGuest`/`isAdmin`, merkezi `errorHandler`) sunucu tarafında kodlandı. Sonraki günlerin kuralları ilgili özelliklerle birlikte uygulanıp doğrulanır.
>
> **Kaynak sırası:** `DECISIONS.md` ile çelişki olursa `DECISIONS.md` geçerlidir ve çelişki kullanıcıya raporlanır. Yeni güvenlik önerileri kullanıcı onaylayana kadar kural sayılmaz.

---

## 1. Temel ilkeler

1. **Güvenlik sunucuda sağlanır.** Arayüzde butonu gizlemek güvenlik değildir; istekler tarayıcı dışından da gönderilebilir.
2. **Varsayılan olarak reddet.** Bir rota `API.md`'de 🔓 işaretli değilse giriş gerektirir.
3. **En az yetki.** Her istek yalnızca kullanıcının yetkili olduğu veriyi okur ve değiştirir.
4. **Kullanıcıdan gelen her veri güvenilmezdir:** body, query, params, cookie, header ve dosyalar.
5. **Gizli bilgi koda, loglara, Git'e ve LocalStorage'a girmez.**
6. **GET istekleri veri değiştirmez** (CSRF koruması yalnızca POST'ları kapsar). Çıkış bile POST'tur.

---

## 2. Parola güvenliği (`bcryptjs`)

| Kural | Neden |
|---|---|
| `await bcrypt.hash(parola, 12)` ile hash'lenir (kayıtta salt rounds 12; seed betiğinde 10). | Salt'lı ve yavaş hash, sızan veritabanından parolanın çözülmesini zorlaştırır (`bcrypt.compare` tur sayısını hash metninden otomatik okur). |
| Doğrulama yalnızca `await bcrypt.compare(girilen, hash)` ile yapılır. | Hash'ler `===` ile karşılaştırılmaz. |
| Async sürümler kullanılır; `hashSync` kullanılmaz. | Senkron hash, Node.js'in tek iş parçacığını bloklar. |
| Düz parola hiçbir yerde saklanmaz, loglanmaz ve sayfada gösterilmez. `password_hash` hiçbir sayfaya veya sorgu sonucuna taşınmaz. | Hash bile sızdırılmamalıdır. |
| Parola 8-64 karakter, en az bir harf ve bir rakam (G1). | bcrypt yalnızca ilk 72 byte'ı kullanır; Türkçe karakterler 2 byte tuttuğu için 64 güvenli sınırdır. |
| Şifre değişikliğinde mevcut parola `compare` ile doğrulanır. | Açık kalmış bir oturumu ele geçiren kişi hesabı tamamen alamasın. |
| Seed parolaları `.env`'den (`ADMIN_PASSWORD` vb.) okunur, koda yazılmaz (V49). | Kodda gizli bilgi olmaz. |

---

## 3. Oturum yönetimi (`express-session`)

| Kural | Neden |
|---|---|
| Session'a **yalnızca** `userId`, `role`, `name` ve `avatar` yazılır (V36; Gün 6'da `avatar` eklendi). `avatar` yalnızca profil fotoğrafının dosya adıdır (UUID + uzantı; hassas değil, üst çubukta DB sorgusu atmamak için tutulur). Şifre, e-posta veya başka kişisel veri yazılmaz. `locals.js` her istekte veritabanına sorgu atmadan `currentUser` bilgisini session'dan üretir. | Session sunucuda tutulsa da gereksiz veri açığı büyütür ve her sayfa isteğinde gereksiz DB yükü önlenir. |
| **"Beni hatırla"** (`POST /giris`): `session.regenerate()`'ten sonra, kutucuk değeri **tam olarak `on`** ise `req.session.cookie.maxAge = 7 gün`; değilse (kutucuk yok, başka değer) `req.session.cookie.expires = false` (tarayıcı kapanınca biten oturum çerezi). Çerezin `httpOnly`, `sameSite: 'lax'`, `secure` ayarları değişmez; yalnızca süre değişir. Kayıt sonrası otomatik girişte çerez varsayılan (2 saat) kalır. Şifre değişiminde oturum yenilenirken bu süre korunur. | Paylaşılan bilgisayarda varsayılan kısa/oturum çerezi güvenli kalır; uzun oturum yalnızca açık tercihle olur. |
| **MemoryStore uyarısı:** Oturumlar sunucu belleğinde tutulur; **sunucu yeniden başlarsa bütün oturumlar düşer** ("Beni hatırla" işaretli olsa bile, çünkü çerez kalır ama sunucudaki oturum kaydı silinir). **Canlıda kalıcı session store (Redis veya MySQL) kullanılır** (Aşama 3). | Geliştirme ve sunum için kabul edildi; yeni paket gerektirdiği için eklenmedi. |
| `SESSION_SECRET` zorunludur; tanımlı değilse uygulama **açılmaz**. En az 64 byte rastgele değer (`.env.example`'daki komutla üretilir). | Tahmin edilebilir anahtar oturum cookie'sinin taklit edilmesine yol açar. |
| `name: 'sb.sid'`, `resave: false`, `saveUninitialized: false`. | Varsayılan `connect.sid` adı gizlenir ve boş oturumlar oluşturulmaz. |
| Girişte ve kayıttan sonraki otomatik girişte **önce** `req.session.regenerate()` ile yeni oturum kimliği üretilir, ardından veriler yazılıp `req.session.save()` çağrılır. | Oturum sabitleme (session fixation) saldırısını engeller. |
| Çıkış yalnızca **`POST /cikis`** (CSRF korumalı; GET ile çıkış yoktur): `req.session.destroy()` ve `res.clearCookie('sb.sid', ...)` aynı `path`/`sameSite`/`httpOnly` ayarlarıyla çağrılır; session silindiği için `/?cikis=1` üzerinden çıkış toast'ı gösterilir. | GET ile çıkış olsaydı kötü niyetli bir `<img>` etiketi bile kullanıcıyı oturumdan düşürebilirdi. |
| `isAuth` korumalı rotalarda oturum yoksa GET isteklerini `/giris?url=<encodeURIComponent(req.originalUrl)>` adresine yönlendirir (GET dışı isteklerde 401 döner); oturum varsa kullanıcının `is_active` bilgisini doğrular, pasifse oturumu yok eder. `isGuest` giriş yapmış kullanıcıyı `/giris` ve `/kayit`'tan `/` adresine yönlendirir. | Admin pasifleştirdiği kullanıcı korumalı işlem yapamaz. |
| Session deposu geliştirmede varsayılan `MemoryStore`'dur (V36); sunucu yeniden başlayınca oturumlar düşer. Canlı ortamda (production) Redis/MySQL gibi kalıcı store kullanılır. | Kalıcı store yeni paket gerektirir; geliştirme ve sunum için kabul edildi (R7). |
| `?url=` ve formdaki `url` yönlendirmesi (`server/utils/safeRedirect.js`): değer **`/` ile başlamalı, `//` ile başlamamalı, `/\` ile başlamamalı ve `:` içermemelidir**; aksi halde `/` kullanılır (V40). | Dışarıdaki bir siteye veya `javascript:` şemasına yönlendirme (open redirect) saldırısını engeller. |

**Cookie ayarları**

| Cookie | Ayarlar |
|---|---|
| `sb.sid` (session) | `httpOnly: true`, `sameSite: 'lax'`, `secure: false` (yerel HTTP; canlıda HTTPS ile `true`), `path: '/'`, `maxAge: 2 saat` (`2 * 60 * 60 * 1000`) |
| `visitor_id` | `httpOnly: true`, `sameSite: 'lax'`, 1 yıl; kişisel veri taşımaz (rastgele UUID) |

`COOKIE_SECURE=false` geliştirmede (`http://localhost`) kullanılır. `secure` açıkken cookie HTTP'de gönderilmez ve localhost'ta giriş bozulur; HTTPS'li ortamda (Aşama 3) `true` olmalıdır. Hiçbir gizli değer **LocalStorage veya sessionStorage'a** konmaz.

---

## 4. CSRF koruması (`csurf`)

*Neden gerekli:* Oturum cookie'si her istekte tarayıcı tarafından otomatik gönderilir; kötü niyetli bir site kullanıcı adına form gönderebilir.

- **Sıra:** `body okuyucular → cookie-parser → express-session → csurf({ cookie: false }) → locals → rotalar`. `csurf` gizli anahtarı ayrı cookie'de değil, doğrudan sunucu session'ında tutar; bu yüzden session önce gelir ve `locals` içinde `res.locals.csrfToken = req.csrfToken()` her görünüme aktarılır.
- **Form:** Her POST formunda `<input type="hidden" name="_csrf" value="<%= csrfToken %>">` bulunur.
- **Kapsam:** Bütün POST/PUT/DELETE istekleri (giriş, kayıt, çıkış, silme ve yükleme dahil). Giriş formu korunmazsa saldırgan kurbanı kendi hesabına giriş yaptırabilir (Login CSRF).
- **Hatalı istek:** `EBADCSRFTOKEN` hatası merkezi `errorHandler`'da **403** ve Türkçe mesaja çevrilir (sunumda gösterilecek).
- **Multipart (dosya yükleme):** Gövde, multer çözülmeden okunamaz; yükleme rotalarında sıra `isAuth/isAdmin → upload → csurf` olur. Genel `csurf` multipart istekleri atlar, rota içindeki `csurf` onları kontrol eder. **Yeni bir yükleme rotasında `csurf` unutulursa o rota korumasız kalır.** Bu madde §17 listesindedir.
- **Bilinen risk (V38, V31):** `csurf@1.11.0` artık güncellenmiyor (`deprecated` uyarısı veriyor). 6 Aralık 2026 paket kurulumu sonunda toplam **`6 vulnerabilities (2 low, 4 moderate)`** bildirildi; paketleri uyumsuz eski sürümlere düşüreceği için `npm audit fix --force` **çalıştırılmadı**. Önlemler: `sameSite: 'lax'` ve `httpOnly: true` session cookie'si, `helmet` başlıkları ve sunum öncesi son kontrol oturumunda (S.4) yeniden `npm audit` kontrolü. Yeni bir `high` veya `critical` açık çıkarsa kullanıcıya bildirilir; kalıcı çözüm Aşama 3'te değerlendirilir.
- **"Token isteri CSRF token'ı ile karşılanıyor"** (V39).

---

## 5. Yetkilendirme (sunucuda)

### 5.1 Kontrol zinciri
1. `isAuth`: Giriş yapılmış mı ve hesap aktif mi? Değilse `/giris?url=...`.
2. `isAdmin`: `role === 'admin'` mı?
3. `workspaceAccess`: Çalışma alanının üyesi mi? Rolü işlem için yeterli mi?
4. Controller: İşleme özel kurallar ("yalnızca atanan kişi durumu ilerletebilir", "kendi sorusunu silebilir").

| Durum | Yanıt |
|---|---|
| Giriş yok | `/giris?url=...` yönlendirmesi (sayfa), 401 değil |
| Giriş var, çalışma alanının **üyesi değil** | **404** ("Sayfa bulunamadı."; alanın varlığı gizlenir, G8) |
| Üye, ama rolü yetmiyor | **403** |
| Admin olmayan admin sayfasında | **403** |
| CSRF hatası | **403** |

### 5.2 Nesne düzeyinde yetki (IDOR)
Adreste hem `:slug` hem `:id` varsa (`/calisma-alanlari/:slug/gorevler/:id`):
1. Çalışma alanı `:slug` ile bulunur, kullanıcının üyeliği ve rolü kontrol edilir (yok → 404).
2. Görev, `id` **ve** `workspace_id = o alanın id'si` koşuluyla aranır. Başka bir alanın görevi bulunamaz → 404.
3. Silme işlemlerinde (`/sorular/:id/sil`, `/cevaplar/:id/sil`) kayıt sahibi `req.session.userId` ile karşılaştırılır.

### 5.3 Toplu alan atama (mass assignment)
- `Model.create(req.body)` veya `instance.update(req.body)` **yazılmaz**; izin verilen alanlar açıkça seçilir. Örneğin `POST /kayit` işleminde yalnızca `firstName`, `lastName`, `email` ve `password` alanları okunur, `role` her zaman sunucuda `'user'` olarak sabit atanır (`req.body.role` veya `req.body.id` kesinlikle alınmaz).
- Kullanıcının değiştiremeyeceği alanlar: `users.role`, `users.is_active`, `users.password_hash`; `workspace_members.role` (yalnızca kurucu rotası); `tasks.status` (yalnızca durum rotası, bir sonraki adıma geçer), `tasks.completed_at`; `*.user_id`, `*.workspace_id`, `*.created_by` (oturumdan veya adresteki alandan alınır).

---

## 6. Girdi doğrulama (`express-validator`)

- Veri kabul eden her POST rotasının `server/validators` içinde bir kural seti vardır. Hata varsa form, girilen değerler (parola hariç) ve hata mesajlarıyla yeniden gösterilir.
- Tür ve biçim: kimlikler `isInt({ min: 1 })`, enumlar `isIn([...])`, tarihler `isISO8601()`, e-posta `isEmail()` + küçük harfe çevirme.
- Her metin alanının uzunluk sınırı vardır (`DATABASE.md` ile uyumlu): ad ve soyad 50, başlık 150, içerik/cevap 5000.
- `trim()` uygulanır. **Escape doğrulamada yapılmaz, çıktıda yapılır** (EJS `<%= %>`).
- Model katmanında `validate` ikinci güvenlik ağıdır.

---

## 7. XSS önlemleri

| Kural | Neden |
|---|---|
| EJS'te kullanıcı verisi **yalnızca `<%= %>`** ile yazılır (otomatik HTML escape). `<%- %>` yalnızca sabit, güvenli partial'lar için kullanılır. | `<script>` içeren başlık, ad, duyuru veya soru kod olarak çalışmasın (G4: içerik düz metindir). |
| Satır sonları CSS `white-space: pre-line` ile korunur; HTML/zengin metin yoktur. | Sanitizer paketi yığında yok. |
| Satır içi `<script>` ve `onclick=` gibi olay öznitelikleri **kullanılmaz**; JS `public/js` altında, olaylar `addEventListener` ile. | Helmet CSP'si satır içi script'i engeller. |
| Kullanıcı verisi `href`/`src` içine konacaksa yalnızca `/` ile başlayan yollar veya `http(s)` kabul edilir. | `javascript:` reddedilir. |
| SVG yüklemesi kabul edilmez. | SVG içinde script çalışabilir. |
| `sitemap.xml` üretilirken değerler XML için escape edilir. | XML bozulmasın. |

---

## 8. SQL Injection önlemleri

- Sorgular Sequelize model metotlarıyla yazılır; değerler parametre olarak gönderilir.
- Ham SQL (`sequelize.query`) yalnızca gerekirse ve **her zaman** `replacements`/`bind` ile kullanılır; kullanıcı verisi template string ile SQL'e eklenmez.
- `order`, sütun veya tablo adı kullanıcıdan geliyorsa izin listesinden seçilir.
- `where` nesnesine istemciden gelen nesne doğrudan verilmez; yalnızca doğrulanmış tekil değerler kullanılır.
- Production'da root yerine kısıtlı MySQL kullanıcısı Aşama 3'tedir.

---

## 9. Brute-force ve kötüye kullanım (`express-rate-limit`)

| Rota | Sınır | Aşıldığında |
|---|---|---|
| `POST /giris` | 15 dakikada 10 deneme | 429 + `"Çok fazla deneme yaptın, 15 dakika sonra tekrar dene."` |
| `POST /kayit` | 15 dakikada 5 deneme | 429 + `"Çok fazla kayıt denemesi yaptın, 15 dakika sonra tekrar dene."` |
| Dosya yükleyen admin rotaları | dakikada 10 | 429 |

- **Giriş hata mesajı ve zamanlama saldırısı önlemi:** Kullanıcı bulunamasa da, hesap pasif olsa da, şifre yanlış olsa da her zaman aynı mesaj döner: **"E-posta veya şifre hatalı."**. Ayrıca kullanıcı bulunamadığında da modül açılışında üretilen sahte bir bcrypt hash'ine karşı `await bcrypt.compare(...)` çalıştırılır; böylece kayıtlı ve kayıtsız e-posta sorguları arasındaki yanıt süresi farkı kapatılır (user enumeration engeli).
- **Bilinen ve kabul edilen risk (kayıt formu e-posta uyarısı):** Kayıt formunda *"Bu e-posta ile kayıtlı bir hesap var."* mesajı kullanıcı kolaylığı için gösteriliyor; bu, e-postanın kayıtlı olup olmadığını açığa çıkarır. Risk, kayıt rate limit'i (`POST /kayit`: 15 dakikada en fazla 5 deneme) ile azaltıldı. Tam çözüm e-posta doğrulaması gerektirir (dış servis eklenmediği için kapsam dışı).
- Davet kodu ve heartbeat sınırları geçersizdir (özellikler yok).

---

## 10. Helmet ve diğer başlıklar

- Helmet uygulamanın başında kullanılır. CSP: `default-src 'self'`; `script-src` için Bootstrap CDN (`https://cdn.jsdelivr.net`); `style-src` için Bootstrap/Bootstrap Icons CDN ve Google Fonts (`https://fonts.googleapis.com`); `font-src` için Bootstrap Icons CDN ve Google Fonts (`https://fonts.gstatic.com`) (V53; takvimde CDN gerekirse yalnızca onaylı CDN). `'unsafe-inline'` ve `'unsafe-eval'` eklenmez. `img-src`: `'self'` ve `data:`.
- `x-powered-by` kapatılır (`app.disable('x-powered-by')`).
- Diğer Helmet varsayılanları (`nosniff`, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy`) açık kalır.
- Gövde okuyucular `limit: '100kb'` ile sınırlanır.
- CORS: sayfalar sunucuda üretildiği ve aynı origin'den geldiği için gerekmez; `cors` paketinin akıbeti 1. günde onaylanır.
- Sunucu yalnızca `127.0.0.1` dinler (V32).
- Statik dosyalar `/static` sanal yolundan, yüklenen dosyalar `/uploads` sanal yolundan sunulur; gerçek klasör yapısı adreste görünmez (V56).

---

## 11. Dosya yükleme güvenliği (`multer`: admin galeri + kullanıcı profil fotoğrafı)

| Kontrol | Kural |
|---|---|
| Kim | Galeri: yalnızca admin (`isAdmin`). Profil fotoğrafı: giriş yapmış kullanıcı, yalnızca kendi fotoğrafı (`isAuth`; kullanıcı id'si session'dan, body'den değil). |
| Boyut | Galeri en fazla **3 MB**, profil fotoğrafı en fazla **1 MB**; tek dosya. `limits.files`, `fields`, `fieldSize` de belirlenir. Ek olarak `uploadLimiter` (15 dk 30 istek). |
| Tür (1. katman) | `fileFilter`: uzantı **ve** MIME tipi birlikte izin listesinde olmalı (jpg/jpeg, png, webp). |
| İçerik (2. katman) | Tarayıcının bildirdiği MIME'a güvenilmez; ilk byte'lar (magic bytes) kontrol edilir (G6). |
| Dosya adı | Diskteki ad `crypto.randomUUID()` + doğrulanmış uzantıdır; orijinal ad kullanılmaz. Path traversal engellenir. |
| Konum | `uploads/public/gallery` ve `uploads/public/avatars` (`/uploads` altından herkese açık sunulur). |
| Yöntem | `memoryStorage`: önce bellekte doğrulanır, sonra diske yazılır. Geçersiz dosya diske hiç yazılmaz. |
| Silme | Kayıt silinirken/değiştirilirken dosya da silinir; yol veritabanındaki kayıttan oluşturulur, istemciden alınmaz. `path.basename` + UUID deseni + `path.resolve` ile uploads klasörünün içinde olduğu doğrulanır (path traversal engeli). |
| CSRF | Yükleme rotalarında sıra `upload → csurf` (§4). Token yalnızca form gövdesinden okunur, URL'den değil. Hepsi `server/middleware/upload.js` içinde tek yerdedir. |

**Magic bytes:**

| Tür | İlk byte'lar |
|---|---|
| JPEG | `FF D8 FF` |
| PNG | `89 50 4E 47 0D 0A 1A 0A` |
| WEBP | `52 49 46 46` ("RIFF"), 8. byte'tan itibaren `57 45 42 50` ("WEBP") |

**Bilinen risk (G\u00fcn 6): EXIF / konum bilgisi temizlenmiyor.** Y\u00fcklenen g\u00f6rseller oldu\u011fu gibi saklan\u0131r; i\u00e7indeki EXIF (GPS konumu, cihaz bilgisi vb.) silinmez, \u00e7\u00fcnk\u00fc bunun i\u00e7in g\u00f6rsel i\u015fleme paketi (ek paket) gerekir ve yeni paket eklenmedi. Galeriye yaln\u0131zca admin y\u00fckleyebildi\u011fi i\u00e7in risk d\u00fc\u015f\u00fckt\u00fcr. Profil foto\u011fraflar\u0131nda (herkese a\u00e7\u0131k `/uploads/avatars` adresi) kullan\u0131c\u0131lar kendi foto\u011fraflar\u0131n\u0131 y\u00fckledi\u011fi i\u00e7in uyar\u0131 olarak not edilir; kal\u0131c\u0131 \u00e7\u00f6z\u00fcm A\u015fama 3'tedir.

---

## 12. Gizli bilgiler ve `.env`

- **Gizli bilgiler:** `DB_PASSWORD`, `SESSION_SECRET`, `ADMIN_PASSWORD`, `DEMO_USER_PASSWORD`. Yalnızca `.env`'de tutulur.
- `.env` `.gitignore`'dadır ve **asla** commit edilmez; depoda yalnızca değerleri boş `.env.example` bulunur. Yeni değişken eklenince `.env.example` güncellenir.
- Kodda yedek değer yazılmaz (`process.env.SESSION_SECRET || 'gizli'` gibi).
- **Başlangıç kontrolü:** `server/app.js` açılışta `SESSION_SECRET` ve `DB_*` değişkenlerini kontrol eder; biri eksikse yalnızca değişken adını yazıp durur (değer yazmaz).
- `.env` dosyasını kullanıcı doldurur; ajan okumaz, göstermez, değiştirmez (V30).
- Sızıntıda anahtar **değiştirilir**; Git geçmişinde kalır.
- `uploads/` da `.gitignore`'dadır.

---

## 13. Loglama

Ayrı log kütüphanesi yoktur; `console` kullanılır (G2).

**Asla loglanmayanlar:**
- Parola (düz veya hash)
- Session kimliği, cookie değerleri, CSRF token'ı
- `Authorization` ve `Cookie` header'ları
- `.env` değerleri
- `process.env` nesnesinin veya config/veritabanı ayar nesnesinin tamamı. İçinde gizli değer olabilecek hiçbir nesne `console.log`, hata mesajı veya sayfa çıktısı ile basılmaz. Hata ayıklama gerekiyorsa yalnızca `DB_PASSWORD: tanımlı / tanımsız` gibi değeri göstermeyen bir çıktı kullanılır.
- Giriş, kayıt ve şifre formlarının body'si

**Kurallar:** `req.body`, `req.headers` ve `req.cookies` toplu loglanmaz. Loglanabilir: zaman, metot, yol, durum kodu, kullanıcı id'si (e-posta değil), hata mesajı; geliştirmede stack trace.

---

## 14. Güvenli hata yönetimi

- Bütün hatalar merkezi `errorHandler` middleware'inde toplanır. Express 5 async hataları otomatik iletir.
- Beklenen hatalar `AppError` ile fırlatılır; kullanıcıya Türkçe mesaj gösterilir.
- Beklenmeyen hatalarda kullanıcıya yalnızca "Beklenmeyen bir hata oluştu." ve **500** sayfası gösterilir. Stack trace, SQL hatası, dosya yolu veya Sequelize iç mesajı sayfaya **yazılmaz**; ayrıntı yalnızca sunucu konsoluna gider.
- `SequelizeUniqueConstraintError` gibi bilinen hatalar anlaşılır mesaja çevrilir.
- `NODE_ENV=production` ise ayrıntılı hata kesinlikle kapalıdır.
- `unhandledRejection` ve `uncaughtException` loglanır ve süreç kapatılır (`server/app.js` bunu yapıyor).
- 403, 404 ve 500 sayfaları sunucu ayrıntısı içermez.

---

## 15. Kullanıcı verilerinin korunması

- **E-posta görünürlüğü (G7):** Bir kullanıcının e-postası yalnızca kendisine ve admin'e gösterilir. Çalışma alanı üye listesinde ve sıralamada yalnızca ad-soyad görünür. Soru ve cevaplarda yalnızca ad-soyad görünür.
- **Herkese açık sayfalar** yalnızca herkese açık veriyi gösterir: yayınlanmış duyurular, galeri, aktif SSS, sorular ve cevaplar, toplam sayılar. Kimin çevrimiçi olduğu yalnızca admin'e gösterilir.
- **Site haritası** yalnızca herkese açık adresleri içerir: `/`, `/duyurular`, yayınlanmış duyuru slug'ları, `/galeri`, `/sorular`, soru slug'ları, `/giris`, `/kayit`, `/site-haritasi`. **Çalışma alanı ve görev adresleri eklenmez.**
- **Slug yetki sayılmaz:** Çalışma alanı sayfasında üyelik kontrolü yapılır; üye olmayana 404 gösterilir.
- **LocalStorage:** yalnızca `sb_theme` gibi `sb_` önekli tercihler. Token, e-posta, ad veya yetki bilgisi saklanmaz.
- **Ziyaretçi kayıtları:** IP adresi saklanmaz; yalnızca rastgele `visitor_id` tutulur.
- Gizlilik politikası ve KVKK metni Aşama 3 kapsamındadır.

---

## 16. Kod yazma ve inceleme kontrol listesi

Güvenlikle ilgili her kod değişikliğinde bu liste kontrol edilir:

- [ ] Rota, `API.md`'deki erişim işaretiyle (🔓 🔐 👑 🏠) aynı middleware zincirine sahip mi?
- [ ] Veri değiştiren rota POST mu, formda `_csrf` alanı var mı? **Yükleme rotasında `csurf`, multer'dan sonra çalışıyor mu?** GET istekleri veri değiştiriyor mu?
- [ ] Kayıt `id` ile geliyorsa sahiplik veya üyelik kontrolü yapılıyor mu? (IDOR; `:id` adresteki `:slug`'ın alanına ait mi?)
- [ ] Body'den yalnızca izin verilen alanlar mı alınıyor? (mass assignment)
- [ ] Her girdi için `express-validator` kuralı ve model `validate` var mı (tür, uzunluk, enum)?
- [ ] Ham SQL varsa `replacements` veya `bind` kullanılıyor mu?
- [ ] EJS'te kullanıcı verisi `<%= %>` ile mi yazılıyor? Satır içi script veya olay özniteliği var mı?
- [ ] `?url=` gibi yönlendirmelerde adres doğrulanıyor mu (yalnızca `/` ile başlayan)?
- [ ] Dosya yüklemede boyut, tür, magic bytes ve rastgele ad var mı?
- [ ] Sayfada `password_hash` veya gereksiz kişisel veri (başkasının e-postası) var mı?
- [ ] Hata sayfası iç ayrıntı sızdırıyor mu?
- [ ] Log satırında parola, session, cookie veya body var mı?
- [ ] Koda gizli bilgi veya yedek anahtar yazılmış mı? `.env.example` güncel mi?
- [ ] Kod, `process.env`'yi, config nesnesini veya `.env`'den gelen bir değeri ekrana, loga ya da sayfaya yazıyor mu?
- [ ] Giriş ve çıkış akışı: `regenerate` ve `destroy` kullanılıyor mu?

---

## 17. Onaylanmış güvenlik kararları (G1-G8) ve durumları

| # | Karar | Durum |
|---|---|---|
| G1 | Parola 8-64 karakter; en az bir harf ve rakam | Geçerli |
| G2 | Loglama `console` ile; hassas veri loglanmaz | Geçerli |
| G3 | Ek rate limit'ler | **Güncel:** giriş 15 dk 10; kayıt 15 dk 5; yükleme 15 dk 30 (`uploadLimiter`); şifre değiştirme kullanıcı başına 15 dk 5 |
| G4 | Düz metin içerik | Geçerli (EJS `<%= %>`) |
| G5 | `csrf-csrf` + `visitor_id` | **Geçersiz** (V36, V38) |
| G6 | Multer `memoryStorage` + magic bytes | Geçerli |
| G7 | Üyeler birbirinin e-postasını görmez | Geçerli |
| G8 | Üye olmayana 404; yetkisi yetmeyene ve admin olmayana 403 | Geçerli |

Yeni güvenlik önerileri kullanıcı onaylayana kadar uygulanmaz.

---

## 18. Aşama 1 dışında kalanlar (Aşama 3)

- HTTPS, domain ve `COOKIE_SECURE=true`
- Kalıcı session deposu (Redis/MySQL; MemoryStore'da sunucu yeniden başlayınca oturumlar düşer, "Beni hatırla" dahil) ve `csurf` yerine bakımı süren bir çözüm
- Yüklenen görsellerden EXIF/konum bilgisinin temizlenmesi (görsel işleme paketi gerekir)
- Kısıtlı yetkili MySQL kullanıcısı
- E-posta doğrulama ve şifre sıfırlama
- Dosyaya log yazma, izleme ve yedekleme
- Otomatik güvenlik testleri
- Gizlilik politikası, kullanım koşulları ve KVKK metni
