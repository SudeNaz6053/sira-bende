# SECURITY — Sıra Bende Güvenlik Kuralları

> **Durum: PLANLANDI.** Henüz kod yazılmadı. Bu dokümandaki hiçbir kural uygulanmış değildir. Her kural, ilgili özellik kodlanırken uygulanır ve `docs/TASKS.md` içindeki ilgili adımın testiyle doğrulanır.
>
> **Kaynak sırası:** Bu doküman `DECISIONS.md`, `ARCHITECTURE.md`, `DATABASE.md` ve `API.md` dosyalarındaki kararları güvenlik açısından toplar ve uygulanabilir kurallara çevirir. Yeni bir teknoloji veya paket eklemez. Bir çelişki görülürse `DECISIONS.md` geçerlidir ve çelişki kullanıcıya raporlanır.
>
> **Güvenlik kararları:** İlk sürümde "onay bekleyen öneri" olarak yazılan 8 madde kullanıcı tarafından onaylandı ve `DECISIONS.md` dosyasına **G1-G8** olarak işlendi (§18). Bundan sonra eklenecek yeni güvenlik önerileri de kullanıcı onaylayana kadar kural sayılmaz.

---

## 1. Temel ilkeler

1. **Güvenlik backend'de sağlanır.** Frontend'deki kontroller (butonu gizlemek, form doğrulama) kullanıcı deneyimi içindir; güvenlik sağlamaz. *Neden:* İstekler tarayıcı dışından (curl, Postman) doğrudan gönderilebilir.
2. **Varsayılan olarak reddet.** Bir uç nokta açıkça herkese açık (🔓, `API.md`) olarak işaretlenmediyse kimlik doğrulama gerektirir.
3. **En az yetki.** Her istek yalnızca kullanıcının yetkili olduğu veriyi okur ve değiştirir.
4. **Kullanıcıdan gelen her veri güvenilmezdir.** Bu kural body, query, params, cookie, header ve dosyaların hepsi için geçerlidir.
5. **Gizli bilgi koda, loglara, Git'e ve LocalStorage'a girmez.**
6. **GET istekleri veri değiştirmez.** *Neden:* CSRF koruması yalnızca POST, PUT, PATCH ve DELETE isteklerini kapsar. Veri değiştiren bir GET isteği bu korumanın dışında kalır.

---

## 2. Parola güvenliği (`bcryptjs`)

| Kural | Neden |
|---|---|
| Parola `bcrypt.hash(parola, 10)` ile hash'lenir (salt rounds 10, `ARCHITECTURE.md` §5). | Salt'lı ve yavaş hash, sızan veritabanından parolanın çözülmesini zorlaştırır. |
| Doğrulama yalnızca `bcrypt.compare(girilen, hash)` ile yapılır. Hash'ler `===` ile karşılaştırılmaz. | bcrypt her seferinde farklı salt üretir; doğrudan karşılaştırma çalışmaz. |
| Async sürümler (`hash`, `compare`) kullanılır; `hashSync` kullanılmaz. | Senkron hash, Node.js'in tek iş parçacığını bloklar. |
| Düz parola hiçbir yerde saklanmaz, loglanmaz ve yanıtta dönmez. `password_hash` alanı da API yanıtlarında **asla** yer almaz. | Hash bile sızdırılmamalıdır. |
| Parola ve e-posta değişikliğinde mevcut parola `compare` ile doğrulanır (`PRD.md` §5.2). | Açık kalmış bir oturumu ele geçiren kişi hesabı tamamen ele geçiremesin. |
| Parola değişince kullanıcının diğer oturumları iptal edilir (`ARCHITECTURE.md` §5). | Çalınmış bir token, parola değişikliğinden sonra geçersiz olsun. |
| Parola uzunluğuna **üst sınır** konur (G1). | bcrypt yalnızca ilk 72 byte'ı kullanır; çok uzun girdiler de sunucuyu yorar. |

---

## 3. JWT (`jsonwebtoken`)

| Kural | Neden |
|---|---|
| Payload yalnızca `{ sub: userId, role: platform_role, jti }` içerir. E-posta, ad veya parola bilgisi konmaz. | JWT şifreli değildir, yalnızca imzalıdır; içeriği herkes okuyabilir. |
| İmzalama `jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN, algorithm: 'HS256' })` ile yapılır. | Algoritma açıkça belirtilir. |
| Doğrulama `jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })` ile yapılır. `jwt.decode` kimlik doğrulama için **kullanılmaz**. | `decode` imzayı kontrol etmez. Algoritma listesi verilmezse algoritma karıştırma saldırılarına açık kalınır. |
| Süre `JWT_EXPIRES_IN` (varsayılan `1d`, `.env.example`). Cookie'nin `maxAge` değeri de aynı süredir. | Çalınan token sınırlı süre geçerli kalır. |
| `jti` ile `user_sessions` kaydı tutulur. `authenticate` middleware'i şu durumlarda **401** döner: imza veya süre geçersiz, oturum yok, oturum `revoked_at` ile iptal edilmiş, oturum `expires_at` geçmiş, kullanıcı pasif (`is_active=false`) veya silinmiş. | JWT tek başına iptal edilemez. Oturum tablosu çıkışı, parola değişikliğini ve hesabın pasifleştirilmesini anında etkili kılar. |
| `JWT_SECRET` en az 64 byte rastgele bir değerdir (`.env.example` içindeki komutla üretilir). | Kısa veya tahmin edilebilir anahtar kırılabilir. |
| `JWT_SECRET` tanımlı değilse uygulama **açılmaz** ve başlangıçta hata verir. | Boş anahtarla imzalanmış token'lar herkes tarafından üretilebilir. |
| `JWT_SECRET` ve `CSRF_SECRET` birbirinden farklıdır. | Bir anahtar sızarsa diğer koruma ayakta kalır. |
| Anahtar değiştirilirse bütün oturumlar geçersiz olur. Bu bilinen ve kabul edilen bir davranıştır. | Sızıntı durumunda acil müdahale yöntemidir. |

---

## 4. Token taşıma ve cookie ayarları

**Token yalnızca HttpOnly cookie'de taşınır.** LocalStorage, sessionStorage, URL veya JavaScript değişkeni kullanılmaz (T4, `DECISIONS.md`). *Neden:* LocalStorage'daki token'ı bir XSS açığı okuyup çalabilir. HttpOnly cookie'yi ise JavaScript okuyamaz.

| Cookie | Ayarlar | Neden |
|---|---|---|
| `token` (JWT) | `httpOnly: true`, `sameSite: 'lax'`, `secure: COOKIE_SECURE === 'true'`, `path: '/'`, `maxAge` = JWT süresi | `lax`: dış bir siteden gelen davet linkine tıklandığında (`/katil/:code`, üst seviye GET) oturum korunur, dış sitelerden gelen POST isteklerinde cookie gönderilmez. |
| CSRF cookie'si (`csrf-csrf`) | `httpOnly: true`, `sameSite: 'lax'`, `secure` aynı ortam değişkeninden, `path: '/'` | Double-submit yönteminin cookie tarafı. |
| `visitor_id` | `httpOnly: true`, `sameSite: 'lax'`, 1 yıl (`ARCHITECTURE.md` §7) | Ziyaretçi sayacı içindir; kişisel veri taşımaz. |

- **Secure ayarı:** `COOKIE_SECURE=false` geliştirmede (`http://localhost`), `true` production'da (HTTPS, Aşama 3) kullanılır. *Neden:* Secure açıkken cookie HTTP bağlantısında gönderilmez ve localhost'ta giriş bozulur. Production'da kapalı kalması ise cookie'yi açık ağda korumasız bırakır.
- **Çıkış:** Cookie, oluşturulurken kullanılan **aynı** `path` ve `sameSite` ayarlarıyla temizlenir. Ayarlar farklı olursa tarayıcı cookie'yi silmez.

---

## 5. CSRF koruması (`csrf-csrf`)

*Neden gerekli:* Token cookie'de taşındığı için tarayıcı onu her istekte otomatik gönderir. Kötü niyetli bir site, kullanıcının adına istek tetikleyebilir.

- Yöntem double-submit cookie'dir: `GET /api/csrf-token` bir token döner, frontend (`client/js/api.js`) bunu `X-CSRF-Token` header'ında gönderir.
- **Kapsam:** Bütün POST, PUT, PATCH ve DELETE istekleri. Giriş, kayıt, heartbeat ve multer ile dosya yükleme istekleri **dahil**. Giriş formu korunmazsa saldırgan kurbanı kendi hesabına giriş yaptırabilir (login CSRF).
- **Hatalı istek:** Token yoksa veya geçersizse **403** döner (sunumda gösterilecek).
- **Token kaynağı:** Token cookie'den veya body'den değil, yalnızca header'dan okunur.
- **Sürüm farkı:** `csrf-csrf` sürümleri arasında yapılandırma API'si değişebiliyor (`ARCHITECTURE.md` R1). Yapılandırma, **kurulu sürümün README'sine** göre yazılır. Bu doküman sürüme özel kod içermez.
- **Oturum kimliği:** Sürüm bir oturum kimliği fonksiyonu istiyorsa, giriş yapmamış ziyaretçilerin de token alabilmesi için kimlik olarak `visitor_id` cookie'si kullanılır (G5).
- **Yapılandırma:** `CSRF_SECRET` `.env` dosyasından okunur. Tanımlı değilse uygulama açılmaz.

---

## 6. Kimlik doğrulama ve yetkilendirme (backend)

### 6.1 Kontrol zinciri
Korumalı bir istek sırayla şu kontrollerden geçer (`ARCHITECTURE.md` §1):

1. `authenticate`: Kim? (§3)
2. `requireAdmin`: Admin uçlarında, `platform_role === 'admin'` mı?
3. `workspaceAccess`: Çalışma alanının üyesi mi? Rolü ve yardımcı yönetici `permissions` yetkisi bu işlem için yeterli mi? (`BUSINESS_RULES.md` §1)
4. Servis katmanı: İşleme özel iş kuralları (ör. "yalnızca atanan kişi tamamlayabilir", "kendi yorumunu düzenleyebilir").

| Durum | Yanıt |
|---|---|
| Giriş yapılmamış veya geçersiz oturum | 401 |
| Giriş yapılmış ama çalışma alanının **üyesi değil** | **404** (alanın ve kaydın varlığı gizlenir, G8) |
| Üye, ama rolü veya yetkisi bu işlem için yetmiyor | 403 |
| Admin olmayan kullanıcı admin uçlarına (`/api/admin/*`, `/admin`) erişiyor | 403 |
| CSRF token'ı yok veya geçersiz | 403 (§5) |

**Karma model (G8):** 404 yalnızca dışarıdan gelen, üye olmayan kişiye döner; mesaj, gerçekten var olmayan bir kayıttaki mesajla **birebir aynıdır** ("Kayıt bulunamadı."). 403 yalnızca bilgi sızdırmadığı yerlerde kullanılır: kişi zaten içeridedir veya erişmeye çalıştığı adres herkesçe bilinir. Admin olan kullanıcı moderasyon amacıyla çalışma alanlarını görebildiği için bu kuraldan etkilenmez (V21).

### 6.2 Nesne düzeyinde yetki (IDOR koruması)
Adreste yalnızca kaydın kimliği geçen uçlarda (`/tasks/:id`, `/comments/:id`, `/announcements/:id`, `/gallery/:id`, `/files/:type/:id` ...) şu sıra izlenir:

1. Kayıt bulunur.
2. Kaydın bağlı olduğu `workspace_id` belirlenir.
3. Kullanıcının **o** çalışma alanındaki üyeliği ve rolü kontrol edilir. Üye değilse, kayıt hiç yokmuş gibi **404** döner (G8). Üyeyse ama yetkisi yetmiyorsa 403 döner.

İstemciden gelen `workspaceId` değerine **güvenilmez**; çalışma alanı her zaman kaydın kendisinden okunur. *Neden:* Kullanıcı, adresteki sayıyı değiştirerek başka bir çalışma alanının görevini açmayı deneyebilir.

### 6.3 Toplu alan atama (mass assignment) koruması
- `Model.create(req.body)` veya `instance.update(req.body)` **yazılmaz**. Her işlem için izin verilen alanlar açıkça seçilir.
- Kullanıcının **asla** değiştiremeyeceği alanlar:
  - `users`: `platform_role`, `is_active`, `password_hash`
  - `workspaces`: `owner_id`, `slug`
  - `tasks`: `status`, `accepted_at`, `completed_at` (yalnızca durum geçişi servisleri değiştirir)
  - `point_transactions`: bütün alanlar
  - Genel: `created_by`, `user_id`, `workspace_id` (oturumdan veya kayıttan alınır)

*Neden:* Kullanıcı body'ye `"platform_role":"admin"` ekleyerek kendini admin yapmayı deneyebilir.

### 6.4 Diğer kurallar
- Arşivlenmiş çalışma alanında yazma işlemleri reddedilir (`BUSINESS_RULES.md` §1).
- Admin'in çalışma alanı içeriğine erişimi yalnızca moderasyon içindir; görev ve puan işlemi yapamaz (V21).
- Puan kayıtları API ile güncellenemez ve silinemez (`DATABASE.md`).
- Yetki kontrolü route'ta middleware ile **ve** gerektiğinde serviste tekrar yapılır. Yalnızca frontend'e güvenilmez.

---

## 7. Girdi doğrulama (`express-validator`)

- **Kapsam:** Veri kabul eden **her** uç noktanın `server/validators` içinde bir kural seti vardır. Sonuçlar `validate` middleware'inde toplanır; hata varsa **422** ve `errors` dizisi döner (`TASKS.md` 2.5).
- **Tür ve biçim:**
  - Sayısal kimlikler pozitif tamsayıdır (`isInt({ min: 1 })`).
  - Enum alanları yalnızca `DATABASE.md` içindeki değerleri kabul eder (`isIn([...])`).
  - Tarihler ISO 8601 biçimindedir (`isISO8601()`).
- **Uzunluk sınırı:** Her metin alanının bir uzunluk sınırı vardır. Örnek sınırlar:

  | Alan | Sınır |
  |---|---|
  | Ad, soyad | 50 |
  | Başlık | 150 |
  | Açıklama, yorum, cevap | 5000 |
  | Mazeret, ret gerekçesi | 1000 |
  | Davet kodu | sabit uzunluk |

  Bu değerler, `DATABASE.md` içindeki sütun tipleriyle uyumlu olacak şekilde kodlama sırasında kesinleştirilir.
- **E-posta:** `isEmail()` ile doğrulanır, `normalizeEmail()` veya küçük harfe çevirme ile normalize edilir (`ARCHITECTURE.md` §5).
- **Temizleme:** Metinlere `trim()` uygulanır. HTML escape **doğrulama aşamasında yapılmaz**; çıktıda yapılır (§8). *Neden:* Veritabanına escape edilmiş metin yazılırsa, metin ileride farklı bir yerde kullanıldığında iki kez escape edilmiş görünür.
- **Beklenmeyen alanlar:** Doğrulama kuralı olmayan alanlar servis katmanında kullanılmaz (§6.3).
- **İş kuralı doğrulamaları:** "Teslim tarihi geçmişte olamaz" gibi kurallar serviste kontrol edilir (`BUSINESS_RULES.md` §2).

---

## 8. XSS (Cross-Site Scripting) önlemleri

| Kural | Neden |
|---|---|
| Kullanıcı verisi DOM'a `textContent` ile yazılır. `innerHTML` kullanılacaksa veri önce `ui.js` içindeki `escapeHtml` ile escape edilir (`AGENTS.md` §3). | Başlık, yorum veya ad alanına yazılan `<script>` kodu çalışmasın. |
| Kullanıcı verisi `href`, `src` veya `on*` gibi özniteliklere yazılmadan önce doğrulanır. Linkler yalnızca uygulama içi göreli yollar veya `http(s)` adresleri olabilir; `javascript:` reddedilir. | Öznitelik bağlamı escape ile korunamaz. |
| HTML dosyalarında satır içi `<script>` bloğu ve `onclick=` gibi satır içi olay öznitelikleri **kullanılmaz**. Bütün JS `client/js` altındaki dosyalardadır; olaylar `addEventListener` ile bağlanır. | Helmet'in CSP'si satır içi script'leri engeller. Bu kural, CSP'yi gevşetmek zorunda kalmamayı sağlar. |
| Duyuru içeriği **düz metin** olarak saklanır ve gösterilir; satır sonları CSS (`white-space: pre-line`) ile korunur. | Zengin metin (HTML) desteği bir sanitizer paketi gerektirir; yığında yok. Karar: G4. |
| SVG yüklemesi kabul edilmez (§12). | SVG içinde script çalışabilir. |
| CSP (Helmet) yalnızca kendi origin'imize ve kullanılan CDN'lere izin verir (§11). | Bir XSS açığı olsa bile dışarıdan script yüklenemesin. |
| Sunucu HTML üretmez; sayfalar statik dosyalardır ve veriler JSON olarak gelir. `sitemap.xml` üretilirken URL'ler XML için escape edilir. | Sunucu tarafında şablon kaynaklı XSS riski olmasın. |

---

## 9. SQL Injection önlemleri

- **Sorgu yöntemi:** Sorgular Sequelize model metotlarıyla yazılır (`findAll`, `findOne`, `update`, `where` nesneleri). Sequelize bu sorgularda değerleri parametre olarak gönderir.
- **Ham SQL:** Ham SQL (`sequelize.query`) yalnızca gerekli olduğunda kullanılır ve değerler **her zaman** `replacements` veya `bind` ile verilir. Kullanıcı verisi template string ile SQL'e **eklenmez**.
- **Sıralama ve alan adları:** `order`, sütun adı ve tablo adı kullanıcıdan alınıyorsa izin verilen değerler listesinden (whitelist) seçilir. *Neden:* Bu parçalar parametre olarak gönderilemez.
- **Operatörler:** `where` nesnesine istemciden gelen nesne doğrudan verilmez; yalnızca doğrulanmış tekil değerler kullanılır. *Neden:* Kullanıcı, beklenen değer yerine sorgu operatörü içeren bir nesne gönderebilir.
- **Veritabanı kullanıcısı:** Production'da uygulama, root yerine yalnızca `sira_bende` veritabanına yetkili ayrı bir MySQL kullanıcısıyla bağlanır (Aşama 3). Geliştirmede root kullanılabilir.

---

## 10. Brute-force ve kötüye kullanım (`express-rate-limit`)

| Uç | Sınır (`ARCHITECTURE.md` §9) | Aşıldığında |
|---|---|---|
| `POST /auth/login`, `POST /auth/register` | 15 dakikada 10 deneme | 429 + Türkçe mesaj |
| Genel `/api` | dakikada 300 istek | 429 |

- **Ek sınırlar** (G3): Davet kodu ile katılma ve katılım talebi 15 dakikada 20; heartbeat dakikada 5; dosya yükleme dakikada 10. *Neden:* Davet kodları deneme yanılmayla bulunmaya çalışılabilir.
- **Giriş hatası mesajı:** Her zaman aynı genel mesaj kullanılır: **"E-posta veya parola hatalı."** "Böyle bir kullanıcı yok" ya da "parola yanlış" gibi ayrı mesajlar verilmez. *Neden:* Ayrı mesajlar, hangi e-postaların kayıtlı olduğunu ortaya çıkarır.
- **Pasif hesaplar:** Pasif veya silinmiş hesaplar giriş yapamaz.
- **Davet kodları:** `crypto.randomBytes` ile üretilir; en az 8 karakter, büyük harf ve rakamdan oluşur. `Math.random` kullanılmaz. *Neden:* Tahmin edilebilir kod, yetkisiz katılım demektir.
- **Heartbeat:** Ziyaretçi başına tek bir oturum kaydını günceller (upsert); her istekte yeni satır açmaz. *Neden:* Tablo şişmesin ve bu uç saldırı aracı olarak kullanılamasın.

---

## 11. Helmet, CORS ve istek sınırları

**Helmet:**
- Uygulamada ilk middleware olarak kullanılır.
- CSP'de `default-src 'self'` kullanılır; `script-src` ve `style-src` için yalnızca kullanılan CDN adresleri (Bootstrap, Bootstrap Icons, FullCalendar) eklenir. `'unsafe-inline'` ve `'unsafe-eval'` eklenmez (§8).
- `img-src`: `'self'` ve `data:`.
- Diğer Helmet varsayılanları açık kalır: `X-Content-Type-Options: nosniff`, `frame-ancestors`/`X-Frame-Options` (clickjacking koruması), `Referrer-Policy`.
- `x-powered-by` başlığı kapatılır. Helmet bunu yapar; `app.disable('x-powered-by')` ile de garantilenir.

**CORS:**
- Frontend ve backend aynı origin'den sunulur (V19), bu yüzden production'da CORS'a ihtiyaç yoktur.
- `cors` yalnızca geliştirmede, `APP_URL` origin'ine ve `credentials: true` ayarıyla açılır.
- `origin: '*'` ile `credentials: true` birlikte **kullanılmaz**.

**İstek boyutu:**
- `express.json({ limit: '100kb' })` ve `express.urlencoded({ extended: false, limit: '100kb' })`.
- Dosyalar bu sınıra tabi değildir; dosya sınırları multer ile belirlenir (§12).

**Proxy:** Uygulama bir proxy arkasında çalışırsa (Aşama 3), rate limit'in gerçek IP'yi görmesi için `trust proxy` doğru ayarlanmalıdır.

---

## 12. Dosya yükleme güvenliği (`multer`)

| Kontrol | Kural |
|---|---|
| Boyut | Görseller en fazla 5 MB, görev ekleri en fazla 10 MB (`ARCHITECTURE.md` §9). Ayrıca `limits.files` (dosya sayısı) ve `limits.fields` (alan sayısı) belirlenir. |
| Tür (1. katman) | `fileFilter` içinde **uzantı ve MIME tipi birlikte** izin listesinden kontrol edilir. Görseller: jpg/jpeg, png, webp. Ekler: görseller + pdf, docx, xlsx, txt, zip. SVG, HTML, JS ve çalıştırılabilir dosyalar reddedilir. |
| İçerik (2. katman) | Tarayıcının bildirdiği MIME tipine güvenilmez. Dosyanın **ilk byte'ları (magic bytes)**, ek paket kullanmadan kısa bir yardımcı fonksiyonla kontrol edilir (aşağıdaki tablo). İçerik bildirilen türle uyuşmazsa dosya reddedilir ve silinir. |
| Dosya adı | Diskteki ad `crypto.randomUUID()` + doğrulanmış uzantıdır. Orijinal ad yalnızca veritabanında (`original_name`) tutulur ve yalnızca gösterim için kullanılır. *Neden:* `../../app.js` gibi bir dosya adıyla klasör dışına yazmayı (path traversal) ve dosyaların birbirinin üzerine yazmasını engeller. |
| Konum | Herkese açık dosyalar `uploads/public`, özel dosyalar `uploads/private` altına yazılır. `uploads/private` statik olarak **sunulmaz**. Yalnızca `GET /api/files/:type/:id` ile, §6.2'deki nesne yetki kontrolünden geçtikten sonra gönderilir (V19). |
| Gönderim | Özel dosyalar `res.sendFile` ile gönderilir. Görsel olmayanlar `Content-Disposition: attachment` ile indirilir. `nosniff` başlığı Helmet'ten gelir. Dosya yolu her zaman veritabanındaki kayıttan oluşturulur, istemciden alınmaz. |
| Temizlik | Doğrulama başarısız olursa veya veritabanı kaydı yazılamazsa diske yazılmış dosya silinir. |

**Magic bytes tablosu:**

| Tür | İlk byte'lar |
|---|---|
| JPEG | `FF D8 FF` |
| PNG | `89 50 4E 47 0D 0A 1A 0A` |
| WEBP | `52 49 46 46` ("RIFF"), 8. byte'tan itibaren `57 45 42 50` ("WEBP") |
| PDF | `25 50 44 46` ("%PDF") |
| ZIP, DOCX, XLSX | `50 4B 03 04` ("PK"). DOCX ve XLSX de ZIP tabanlıdır; uzantı ayrıca kontrol edilir. |
| TXT | Sabit imza yoktur. NUL (`00`) byte içermemesi ve geçerli UTF-8 olması kontrol edilir. |

**Yöntem (G6):** Kontrolün kolay yapılması için multer'da `memoryStorage` kullanılır. Byte'lar kontrol edildikten sonra dosya rastgele adla diske yazılır. Bu yöntem 10 MB sınırıyla bellek açısından uygundur .

---

## 13. Gizli bilgiler ve `.env`

- **Gizli bilgiler:** `DB_PASSWORD`, `JWT_SECRET`, `CSRF_SECRET`, `ADMIN_PASSWORD`. Bunlar yalnızca `.env` dosyasında tutulur ve `dotenv` ile okunur.
- **Git:** `.env` dosyası `.gitignore` içindedir ve **asla** commit edilmez. Depoda yalnızca değerleri boş bırakılmış `.env.example` bulunur. Yeni bir değişken eklenince `.env.example` de güncellenir (`AGENTS.md` §3).
- **Kodda gizli bilgi olmaz.** Varsayılan parola veya `process.env.JWT_SECRET || 'gizli'` gibi yedek değerler **yazılmaz**.
- **Başlangıç kontrolü:** Uygulama açılırken zorunlu değişkenler (`DB_*`, `JWT_SECRET`, `CSRF_SECRET`) kontrol edilir; biri eksikse anlaşılır bir hata ile durur.
- **Seeder admin hesabı:** Admin parolası `ADMIN_PASSWORD` değişkeninden okunur, koda yazılmaz. README'de demo hesapları yalnızca geliştirme ortamı için verilir.
- **Kullanıcının rolü:** `.env` dosyasını kullanıcı doldurur. Ajan parola veya anahtar istemez ve sohbete yazdırmaz (`AGENTS.md` §5).
- **Sızıntı durumunda:** Bir anahtar yanlışlıkla commit edilirse silmek yetmez. Anahtar **değiştirilir**, çünkü Git geçmişinde kalır.
- **`uploads/`:** Bu klasör de `.gitignore` içindedir; kullanıcı dosyaları depoya girmez.

---

## 14. Loglama

Projede ayrı bir log kütüphanesi yoktur; loglama `console` ile yapılır (G2).

**Asla loglanmayanlar:**
- Parola (düz veya hash)
- JWT ve cookie değerleri
- CSRF token'ı
- `Authorization` ve `Cookie` header'ları
- `.env` değerleri
- `process.env` nesnesinin veya config/veritabanı ayar nesnesinin tamamı. İçinde gizli değer olabilecek hiçbir nesne `console.log`, hata mesajı veya API yanıtı ile ekrana basılmaz. Hata ayıklama gerekiyorsa yalnızca `DB_PASSWORD: tanımlı / tanımsız` gibi değeri göstermeyen bir çıktı kullanılır.
- Giriş, kayıt, parola ve e-posta değişikliği isteklerinin body'si
- Davet kodları

**Loglama kuralları:**
- `req.body`, `req.headers` ve `req.cookies` toplu olarak loglanmaz.
- **Loglanabilecekler:** Zaman, HTTP metodu, yol, durum kodu, kullanıcı id'si (e-posta değil), hata mesajı ve geliştirmede stack trace.
- **Production:** Loglar yalnızca sunucuda kalır; istemciye gönderilmez (§15).

---

## 15. Güvenli hata yönetimi

- **Merkezi yakalama:** Bütün hatalar `errorHandler` middleware'inde toplanır (`AGENTS.md` §3). Async route'lardaki hatalar da buraya ulaşmalıdır.
- **Beklenen hatalar:** `AppError` ile fırlatılır ve kullanıcıya Türkçe, anlaşılır bir mesaj gider.
- **Beklenmeyen hatalar:** Kullanıcıya yalnızca "Beklenmeyen bir hata oluştu." mesajı ve **500** gider. Stack trace, SQL hatası, dosya yolu veya Sequelize iç mesajı **istemciye gönderilmez**. Ayrıntı yalnızca sunucu loguna yazılır (§14).
- **Sequelize hataları:** Benzersizlik ihlali (`SequelizeUniqueConstraintError`) gibi bilinen hatalar uygun koda çevrilir (ör. 409 "Bu kayıt zaten var"). Ham hata mesajı döndürülmez.
- **Durum kodları:** 400 (geçersiz geçiş), 401, 403, 404, 409, 413 (dosya çok büyük), 422 (doğrulama), 429, 500.
- **Ortama göre davranış:** `NODE_ENV=production` ise ayrıntılı hata kesinlikle kapalıdır; geliştirmede stack yalnızca konsola yazılır.
- **Süreç düzeyinde hatalar:** `unhandledRejection` ve `uncaughtException` loglanır. Süreç tutarsız durumda çalışmaya devam etmez.
- **HTML sayfa hataları:** 403, 404 ve 500 sayfaları sunucu ayrıntısı içermez.

---

## 16. Kullanıcı verilerinin korunması

- **API yanıtları:**
  - Kullanıcı nesneleri yanıtta yalnızca gerekli alanlarla döner. `password_hash`, `deleted_at` ve oturum bilgileri **hiçbir zaman** yer almaz.
  - Modelde `password_hash` alanı varsayılan sorgulardan hariç tutulur (`defaultScope`); yalnızca giriş servisinde açıkça istenir.
- **E-posta görünürlüğü:** Bir kullanıcının e-postası yalnızca kendisine ve admin'e gösterilir. Çalışma alanı üyeleri birbirinin yalnızca adını, soyadını ve fotoğrafını görür (G7).
- **Herkese açık uçlar:** Yalnızca herkese açık veriyi döner:
  - Platform duyuruları (`workspace_id IS NULL`, `is_public=true`, `published_at` dolu).
  - Genel galeri.
  - Aktif SSS kayıtları.
  - Toplam sayılar (ziyaretçi ve çevrimiçi). Kimin çevrimiçi olduğu yalnızca admin'e gösterilir.
- **Site haritası:** `sitemap.xml` ve `/site-haritasi` yalnızca herkese açık adresleri içerir. Çalışma alanı, soru, görev ve çalışma alanı duyurusu slug'ları **eklenmez**. *Neden:* Slug'lar özel çalışma alanlarının adlarını ve içeriklerini ortaya çıkarır.
- **Slug yetki sayılmaz.** Slug ile açılan her özel sayfada üyelik kontrolü yapılır; üye olmayana 404 döner (§6.2, G8).
- **LocalStorage:** Yalnızca `sb_` önekli tercih anahtarları saklanır (`UI_GUIDELINES.md`). Token, e-posta, ad veya yetki bilgisi saklanmaz.
- **Ziyaretçi kayıtları:** IP adresi saklanmaz; yalnızca rastgele `visitor_id` tutulur (`DATABASE.md`).
- **Silme:** Soft delete edilen kullanıcı giriş yapamaz ve listelerde görünmez. Puan kayıtları denetim amacıyla saklanır.
- **Gizlilik politikası ve KVKK metni** Aşama 3 kapsamındadır (`PRD.md` §3).

---

## 17. Kod yazma ve inceleme kontrol listesi

Güvenlikle ilgili her kod değişikliğinde ve kod incelemesinde bu liste kontrol edilir:

- [ ] Uç nokta, `API.md` içindeki erişim işaretiyle (🔓 🔐 👑 🏠) aynı middleware zincirine sahip mi?
- [ ] Veri değiştiren uç CSRF korumalı mı? GET istekleri veri değiştirmiyor mu?
- [ ] Kayıt kimliğiyle gelen istekte, çalışma alanı kaydın kendisinden okunup üyelik kontrol ediliyor mu? (IDOR)
- [ ] Body'den yalnızca izin verilen alanlar mı alınıyor? (mass assignment)
- [ ] Her girdi için `express-validator` kuralı var mı (tür, uzunluk, enum)?
- [ ] Ham SQL varsa `replacements` veya `bind` kullanılıyor mu?
- [ ] Frontend'de kullanıcı verisi `textContent` ile mi yazılıyor? Satır içi script veya olay özniteliği var mı?
- [ ] Dosya yüklemede boyut, tür ve magic bytes kontrolü ile rastgele dosya adı var mı?
- [ ] Yanıtta `password_hash` veya gereksiz kişisel veri var mı?
- [ ] Hata mesajı iç ayrıntı sızdırıyor mu?
- [ ] Log satırında parola, token, cookie veya body var mı?
- [ ] Koda gizli bilgi veya yedek anahtar yazılmış mı? `.env.example` güncel mi?
- [ ] Kod, `process.env`'yi, config nesnesini veya `.env`'den gelen bir değeri ekrana, loga ya da yanıta yazıyor mu?

---

## 18. Onaylanmış güvenlik kararları (G1-G8)

İlk sürümde "onay bekleyen öneri" olan bu maddeler kullanıcı tarafından **onaylandı** (20 Kasım 2026). Asıl kayıt `DECISIONS.md` içindeki "Güvenlik kararları" bölümüdür; burada yalnızca özetlenir.

| # | Karar |
|---|---|
| G1 | Parola 8-64 karakter; en az bir harf ve bir rakam. |
| G2 | Loglama Aşama 1'de `console` ile; dosya logu ve izleme Aşama 3'te. |
| G3 | Ek rate limit'ler: davet kodu ile katılma ve katılım talebi 15 dakikada 20; heartbeat dakikada 5; dosya yükleme dakikada 10. |
| G4 | Duyuru, soru ve cevap içerikleri düz metin; HTML/zengin metin yok. |
| G5 | `csrf-csrf` oturum kimliği olarak `visitor_id` cookie'si kullanılır (kurulu sürüm destekliyorsa; R1). |
| G6 | Multer `memoryStorage`: önce boyut, tür ve magic bytes doğrulanır, sonra rastgele adla diske yazılır. |
| G7 | Üyeler birbirinin e-postasını görmez; yalnızca ad, soyad ve fotoğraf görünür. |
| G8 | Karma yanıt modeli: üye olmayana 404; yetkisi yetmeyen üyeye, admin olmayanın admin erişimine ve CSRF hatasına 403; giriş yapmamışa 401 (§6.1). |

Bundan sonraki yeni güvenlik önerileri kullanıcı onaylayana kadar uygulanmaz; onaylanınca `DECISIONS.md` dosyasına eklenir ve bu tablo güncellenir.

---

## 19. Aşama 1 kapsamı dışında kalanlar (Aşama 3)

- HTTPS, domain ve `COOKIE_SECURE=true`
- Uygulama için ayrı ve kısıtlı yetkili MySQL kullanıcısı
- E-posta doğrulama ve şifre sıfırlama
- Dosyaya log yazma, izleme ve yedekleme
- Otomatik güvenlik testleri
- Gizlilik politikası, kullanım koşulları ve KVKK metni
