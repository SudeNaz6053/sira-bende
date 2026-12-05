# TASKS — Yol Haritası (Aşama 1)

## ▶ ŞU AN KALDIĞIMIZ YER

- **Faz 0, Adım 0.7: Yerel ilk commit ve `master` → `main`.** Henüz başlanmadı; adım adım, her komut için kullanıcı onayıyla ilerlenecek. İlk commit'ten önce `git status` kontrolü zorunlu.
- Adım 0.6 tamamlandı (21 Kasım 2026): `server/app.js` (zorunlu değişken kontrolü, `GET /` test ucu) ve `start`/`dev` script'leri. Sunucu yalnızca `127.0.0.1` dinler (V32). Kullanıcı tarayıcıda doğruladı; `JWT_SECRET` = `CSRF_SECRET` hata testi geçti (çıkış kodu 1). dotenv `quiet: true` ile sessiz (R5 çözüldü).
- Adım 0.5 tamamlandı (21 Kasım 2026): `.env` kullanıcı tarafından oluşturuldu; `git status`'ta yok (`.gitignore` kuralıyla doğrulandı); 14 değişkenin hepsi "tanımlı", `JWT_SECRET` ≠ `CSRF_SECRET`, `JWT_SECRET` ≥ 64 karakter.
- Adım 0.4 tamamlandı (20 Kasım 2026): klasör yapısı ve `.sequelizerc`.
- Adım 0.3 tamamlandı (20 Kasım 2026): 16 paket kuruldu (sürümler `ARCHITECTURE.md` §10). `npm audit` 8 moderate açık, V31 ile kabul edildi.
- Adım 0.2 tamamlandı (20 Kasım 2026): `git init`, `npm init -y`, `.gitignore`. Henüz commit yok.
- Adım 0.1 tamamlandı (20 Kasım 2026): Node v24.14.1, npm 11.11.0, MySQL 8.0.46 (PATH'te), Git 2.51.0, Windows. MySQL servisi çalışıyor (kullanıcı beyanı). GitHub hesabı var.
- **Henüz hiç kod yazılmadı.** `.env.example`, `.gitignore`, `package.json`, `.sequelizerc` ve `server/app.js` dışında proje dosyası yok.

Her adımda bir **Test** satırı vardır. Test kullanıcıyla birlikte geçmeden adım `[x]` yapılmaz.

> ⚠️ Paket kurulumu, veritabanı işlemleri, migration, seeder, git ve dosya silme işlemleri **kullanıcı onayı olmadan yapılmaz** (`AGENTS.md` §5 madde 11).
>
> 🔒 Güvenlikle ilgili her adımdan önce `docs/SECURITY.md` okunur. "G" ile başlayan kodlar (G1-G8), `DECISIONS.md` içindeki güvenlik kararlarıdır.

---

## Takvim ve öncelik kuralı

**Sunum: Ocak 2027 başı.** Plan 6 haftaya bölündü. Sıralama ilkesi: önce temel altyapı, sonra **hocanın kriterleri**, sonra projenin özü olan görev sistemi, en son cilalama.

| Hafta | Tarih | Fazlar | Kazanılan hoca kriterleri |
|---|---|---|---|
| 1 | 20–30 Kasım | Faz 0–3: Kurulum, veritabanı, güvenlik altyapısı, kayıt ve giriş | CSRF, Token, Migration, Güvenlik |
| 2 | 1–7 Aralık | Faz 4: Herkese açık site ve temel admin paneli | Site Map, Ziyaretçi Sayacı, Online, Duyuru, Galeri, Soru-Cevap (SSS), Admin Panel, LocalStorage |
| 3 | 8–14 Aralık | Faz 5–6: Bildirim altyapısı, çalışma alanları ve üyelik | Yetkilendirme, Slugify |
| 4 | 15–21 Aralık | Faz 7–8: Görevler, puanlama ve otomatik kontrol | Projenin özü |
| 5 | 22–28 Aralık | Faz 9–10: Dashboard, takvim, çalışma alanı içerikleri, moderasyon | Soru-Cevap (tam) |
| 6 | 29 Aralık – sunum | Faz 11–12: Cilalama, demo verisi, teslim, prova | Tasarım, Düzen, Emek |

**Kurallar:**
- **Hafta hedefleri yönlendiricidir.** Bir hafta gecikirse sonraki faz kaydırılır, ama **sıra değişmez**. Önce hoca kriterleri tamamlanır.
- **Son haftada yeni özellik eklenmez.** Yalnızca düzeltme, test ve prova yapılır.

> **Not (sıralama ve numaralama):** Plan 20 Kasım 2026'da bu haftalık sıraya göre yeniden düzenlendi. Adımların içeriği korundu; yalnızca sırası ve numaraları değişti.

---

## Biten işler (tasarım)

- [x] Proje fikri ve amacı belirlendi
- [x] Kademeli geliştirme kararı alındı (zorunlu isterler Aşama 1'de)
- [x] Ziyaretçi ve kullanıcı özellikleri belirlendi
- [x] Çalışma alanı sistemi tasarlandı
- [x] Roller belirlendi
- [x] Görev yönetimi tasarlandı
- [x] Puanlama ve ceza sistemi belirlendi
- [x] Dashboard tasarlandı
- [x] Takvim kararı alındı
- [x] Arama ve filtreler belirlendi
- [x] Duyuru, galeri ve Q&A tasarlandı
- [x] Bildirim sistemi belirlendi
- [x] Admin paneli gereksinimleri belirlendi
- [x] Veritabanı tablo taslağı hazırlandı
- [x] ER diyagramının ilk taslağı kullanıcı tarafından oluşturuldu
- [x] ER diyagramı revize edildi (12 değişiklik; `DATABASE.md` §1)
- [x] Teknoloji yığını seçildi
- [x] Klasör ve mimari taslağı hazırlandı
- [x] Hoca kriterleri özelliklerle eşleştirildi (`PRD.md` §9)
- [x] Aşama 1 kapsam listesi ve eksik analizi yapıldı (`DECISIONS.md` V8-V16)
- [x] Proje hafızası dokümanları oluşturuldu (bu klasör)
- [x] Güvenlik dokümanı (`SECURITY.md`) hazırlandı; G1-G8 güvenlik kararları onaylandı (`DECISIONS.md`)
- [x] Yol haritası 6 haftalık sunum takvimine göre yeniden sıralandı

---

# HAFTA 1 (20–30 Kasım): Temel

## Faz 0 — Kurulum ve iskelet

- [x] **0.1** Kurulum doğrulaması: `node -v`, `npm -v`, `mysql --version`. Windows'ta `mysql` tanınmazsa PATH ayarı yapılacak. **Test:** Üç komut da sürüm numarası yazdırır.
- [x] **0.2** `git init`, `npm init -y`, `.gitignore` (`node_modules/`, `.env`, `uploads/`). **Test:** `package.json` var; `git status` çalışıyor.
- [x] **0.3** Paket kurulumu. Ana paketler: `express sequelize mysql2 dotenv bcryptjs jsonwebtoken cookie-parser cors helmet express-rate-limit csrf-csrf express-validator multer slugify`. Geliştirme paketleri: `-D nodemon sequelize-cli`. Her paketin görevi açıklanacak ve kurulum **kullanıcı onayından sonra** yapılacak. **Test:** `npm ls --depth=0` listede hepsini gösterir.
- [x] **0.4** Klasör yapısı (`ARCHITECTURE.md` §3) ve `.sequelizerc` oluşturulur. **Test:** Ağaç planla eşleşiyor.
- [x] **0.5** `.env.example` zaten var. **`.env` dosyasını ajan oluşturmaz, okumaz, göstermez ve değiştirmez (V30):** kullanıcı `.env`'yi `.env.example`'dan elle kopyalayıp doldurur. Ajan yalnızca hatırlatır ve `.env.example`'a bakarak doldurulacak değişkenleri listeler. Varlık kontrolü gerekirse yalnızca "tanımlı / tanımsız" bilgisi veren kodla yapılır. **Test:** `.env` dosyası `git status` çıktısında görünmüyor.
- [x] **0.6** `server/app.js` minimal haliyle yazılır (Express + `GET /` test ucu); `start` ve `dev` script'leri eklenir. Zorunlu ortam değişkenleri eksikse uygulama açılmaz (`SECURITY.md` §13). `dotenv@18` yükleme mesajı kontrol edilir: değer değil yalnızca sayı göstermeli; gerekirse `quiet` ayarı kullanılır (R5). **Test:** `npm run dev`, ardından `http://localhost:3000` yanıt veriyor; `JWT_SECRET` silinince uygulama anlaşılır bir hata ile duruyor.
- [ ] **0.7** Yerel ilk commit ve `master` → `main` dal adı değişikliği (V27; ikisi de kullanıcı onayıyla). Ajan **yalnızca yerel Git** işlemleri yapar; GitHub'a ait hiçbir işlem yapmaz (repo oluşturma, `git remote`, `git push`, `git pull`), repo adresi, kullanıcı adı, şifre veya token istemez, `git config`'e dokunmaz (gerekirse yalnızca `git config user.name` ile tanımlı olduğunu doğrular). Depo GitHub'da **PRIVATE** ve adı `sira-bende` olacak; repoyu oluşturmayı ve push'u kullanıcı kendi PowerShell penceresinden yapar (gün sonunda veya faz bitince). Commit her test edilmiş adım sonunda, onayla yapılır. **İlk commit'ten önce zorunlu kontrol:** Ajan `git status` çıktısını kullanıcıya gösterir. Listede `.env`, `node_modules/` veya `uploads/` **olmamalıdır**. *Neden:* Gizli bilgi bir kere GitHub'a giderse silmek yetmez; parola ve anahtarların değiştirilmesi gerekir (`SECURITY.md` §13). **Test:** `git status` çıktısında `.env` yok; yerel `main` dalında ilk commit var ve `git ls-files` içinde `.env` bulunmuyor. (GitHub'daki görünümü kullanıcı kendi tarafında kontrol eder.)

## Faz 1 — Veritabanı

- [ ] **1.1** MySQL'de `sira_bende` veritabanı `utf8mb4` ile oluşturulur. **Test:** Workbench'te veya `SHOW DATABASES` ile görünüyor.
- [ ] **1.2** `server/config/config.js` ve `server/config/database.js` yazılır; bağlantı `authenticate()` ile test edilir. **Test:** Sunucu açılınca "Veritabanı bağlantısı başarılı" yazar.
- [ ] **1.3** `users` migration'ı ve modeli yazılır; `password_hash` varsayılan sorgulardan hariç tutulur (`defaultScope`, `SECURITY.md` §16). **Test:** `npm run db:migrate` çalışır, tablo oluşur ve `User.findAll()` sonucunda `password_hash` yok.
- [ ] **1.4** Çalışma alanı grubu migration ve modelleri: workspaces, workspace_members, workspace_invitations, join_requests. **Test:** Tablolar, FK'lar ve UNIQUE kuralları oluştu.
- [ ] **1.5** Görev grubu: tasks, task_comments, task_attachments, task_activities. **Test:** Aynı.
- [ ] **1.6** Puan grubu: point_transactions, penalty_excuses. **Test:** `UNIQUE(task_id, user_id, type)` var.
- [ ] **1.7** İçerik grubu: announcements, gallery_images, questions, answers, faqs. **Test:** Aynı.
- [ ] **1.8** Sistem grubu: notifications, user_sessions, visitor_logs, platform_settings. **Test:** 20 tablo tamam.
- [ ] **1.9** `models/index.js` içinde bütün ilişkiler tanımlanır. **Test:** Örnek bir `include` sorgusu hatasız çalışıyor.
- [ ] **1.10** `npm run db:reset` script'i yazılır. **Test:** Tüm migration'lar geri alınıp tekrar uygulanabiliyor.

## Faz 2 — Çekirdek altyapı ve güvenlik

- [ ] **2.1** `AppError`, `response` yardımcıları, `errorHandler`, 404 yedek rotası. **Test:** Olmayan bir API ucu standart 404 JSON yanıtı döner; bilerek hata fırlatan bir test ucunda yanıtta stack trace yok (`SECURITY.md` §15).
- [ ] **2.2** Helmet (CDN'lere izin veren CSP ile), cors (yalnızca geliştirmede, `APP_URL` ile), JSON ve urlencoded okuyucular (100 kb sınırlı), cookie-parser, statik dosya sunumu (`SECURITY.md` §11). **Test:** `client/index.html` açılıyor, CDN'ler yükleniyor; yanıt başlıklarında `X-Powered-By` yok.
- [ ] **2.3** CSRF (`csrf-csrf`, oturum kimliği `visitor_id`, G5) ve `GET /api/csrf-token`; `client/js/api.js` yazılır. **Test:** Token'sız POST 403 alır, token'lı POST geçer.
- [ ] **2.4** Rate limiter'lar: giriş/kayıt (15 dakikada 10), genel API (dakikada 300) ve G3 sınırları için hazır limiter'lar (davet kodu ve katılım talebi 15 dakikada 20, heartbeat dakikada 5, dosya yükleme dakikada 10). G3 limiter'ları ilgili uçlar yazıldığında bağlanır ve o adımlarda test edilir. **Test:** 11. hatalı giriş denemesi 429 ve Türkçe mesaj alır.
- [ ] **2.5** `validate` middleware'i. **Test:** Eksik alanlı istek 422 ve `errors` dizisi döner.

## Faz 3 — Kayıt, giriş ve profil

- [ ] **3.1** Kayıt (servis, controller, validator); register sayfası. Parola kuralı: 8-64 karakter, en az bir harf ve bir rakam (G1). **Test:** Kullanıcı oluşur ve şifre veritabanında hash'li. 7 karakterlik veya rakamsız parola 422 alıyor.
- [ ] **3.2** Giriş: JWT cookie'ye konur (`SECURITY.md` §3-§4), `user_sessions` kaydı yazılır; login sayfası. **Test:** DevTools'ta HttpOnly `token` cookie'si görünüyor. Yanlış e-posta ile yanlış parola **aynı** mesajı veriyor: "E-posta veya parola hatalı."
- [ ] **3.3** `authenticate` middleware'i, `GET /api/auth/me`, çıkış (`revoked_at`). **Test:** Çıkıştan sonra eski token ile `/me` isteği 401 alır.
- [ ] **3.4** Navbar oturum durumu (`auth.js`) ve korumalı sayfa yönlendirmesi. **Test:** Giriş yapmadan `/panel` adresine gidince giriş sayfasına yönlenir.
- [ ] **3.5** Profil görüntüleme, ad ve soyad düzenleme; yalnızca izin verilen alanlar alınır (`SECURITY.md` §6.3). **Test:** Değişiklik kaydediliyor. Body'ye `"platform_role":"admin"` eklenince rol **değişmiyor**.
- [ ] **3.6** Profil fotoğrafı (multer `memoryStorage` + magic bytes kontrolü, G6; `uploads/public/avatars`, rastgele dosya adı). **Test:** 5 MB'tan büyük veya resim olmayan dosya reddediliyor. Uzantısı `.jpg` yapılmış bir `.txt` dosyası (sahte resim) reddediliyor ve diske yazılmıyor.
- [ ] **3.7** E-posta ve şifre değiştirme (mevcut şifre ile; diğer oturumlar iptal edilir). **Test:** Yanlış mevcut şifre ile değişiklik reddediliyor.
- [ ] **3.8** Hesabı devre dışı bırakma ve silme (V22 kuralıyla). **Test:** Pasif kullanıcı giriş yapamıyor.
- [ ] **3.9** `requireAdmin` middleware'i ve admin hesabı seeder'ı (parola `ADMIN_PASSWORD` değişkeninden). **Test:** Admin olmayan kullanıcı `/api/admin/*` adresinde 403 alır (G8).

---

# HAFTA 2 (1–7 Aralık): Herkese açık site ve hoca kriterleri

## Faz 4 — Ana sayfa, sayaçlar, site haritası, içerik modülleri, temel admin paneli

- [ ] **4.1** Ortak sayfa düzeni: navbar, footer (site haritası linki ve sayaç alanları), `ui.js` (toast, boş liste mesajı, `escapeHtml`), `storage.js` ve tema anahtarı (`sb_theme`). **Test:** Tema değiştirilip sayfa yenilenince korunuyor (LocalStorage kriteri). Hiçbir HTML dosyasında satır içi script veya `onclick=` yok.
- [ ] **4.2** Hibrit ana sayfa (tanıtım, özellikler, nasıl çalışır; duyuru, galeri ve SSS bölümleri için yer). **Test:** Giriş yapmamış kullanıcı görüntüleyebiliyor; 360 px genişlikte düzgün görünüyor.
- [ ] **4.3** `visitorTracker` ve ziyaretçi sayacı (`GET /api/stats/public`). **Test:** Sayfa yenilenince sayı artmıyor; farklı tarayıcıda artıyor.
- [ ] **4.4** Heartbeat ve çevrimiçi sayısı; footer'da gösterim. Heartbeat ziyaretçi başına tek kaydı günceller ve G3 limitine tabidir. **Test:** İkinci tarayıcı açılınca sayı artıyor, 5 dakika sonra düşüyor; dakikada 5'ten fazla heartbeat 429 alıyor.
- [ ] **4.5** Admin paneli iskeleti (`/admin`): yerleşim, istatistikler ve son 14 günün ziyaretçi grafiği. **Test:** Admin olmayan 403 alıyor; grafik verisi görünüyor.
- [ ] **4.6** Platform duyuruları: admin CRUD, slug, görsel, taslak; ana sayfada liste ve `/duyurular/:slug`. İçerik düz metindir (G4). **Test:** `/duyurular/:slug` açılıyor, taslak herkese görünmüyor, `<script>` içeren içerik düz metin olarak görünüyor.
- [ ] **4.7** Genel galeri: admin yükleme ve silme (G6 kontrolleriyle), ana sayfada grid ve büyütme modal'ı. **Test:** Görsel büyüyor; sahte resim dosyası reddediliyor.
- [ ] **4.8** SSS: admin yönetimi, ana sayfada akordeon. **Test:** Pasif SSS görünmüyor.
- [ ] **4.9** `/sitemap.xml` (dinamik) ve `/site-haritasi`. **Test:** XML geçerli, içinde yayınlanmış platform duyurularının slug'ları var. Taslak duyuru, çalışma alanı, soru veya çalışma alanı duyurusu slug'ı **yok** (`SECURITY.md` §16).
- [ ] **4.10** Admin kullanıcı yönetimi (aktif/pasif, rol) ve çevrimiçi kullanıcı listesi. **Test:** Pasif yapılan kullanıcı giriş yapamıyor; liste footer'daki sayıyla tutarlı.

> **Hafta 2 sonu kontrol noktası:** Site Map, Ziyaretçi Sayacı, Online, Duyuru, Galeri, SSS, Admin Panel ve LocalStorage kriterleri çalışır durumda olmalı. Eksik varsa Hafta 3'e geçilmeden tamamlanır.

---

# HAFTA 3 (8–14 Aralık): Çalışma alanları ve yetkilendirme

## Faz 5 — Bildirim altyapısı

- [ ] **5.1** `notificationService` (bildirim oluşturma), `GET /api/notifications`, okunmamış sayısı, okundu ve tümünü okundu işaretleme. **Test:** Test amaçlı oluşturulan bildirim listede görünüyor; okundu işaretleniyor.
- [ ] **5.2** Navbar'da zil ikonu, 30 saniyede bir okunmamış sayısı kontrolü, bildirim sayfası. **Test:** Sayı doğru güncelleniyor. Tetikleyiciler (`BUSINESS_RULES.md` §5) ilgili özellikler yazılırken eklenir.

## Faz 6 — Çalışma alanları ve üyelik

- [ ] **6.1** `utils/slug.js` (benzersiz slug üretimi). **Test:** "Çalışma Şöleni" iki kez girilince `calisma-soleni` ve `calisma-soleni-2` üretiliyor.
- [ ] **6.2** Çalışma alanı oluşturma (oluşturan kişi `owner` ve `yonetici` üye olur) ve listeleme. **Test:** Listede görünüyor.
- [ ] **6.3** `workspaceAccess` middleware'i (üyelik, rol ve yetki kontrolü). Çalışma alanı her zaman kaydın kendisinden okunur (IDOR koruması, `SECURITY.md` §6.2). **Test:** Üye olmayan kullanıcı **404** alır (G8); üye ama yetkisi yetmeyen kullanıcı **403** alır.
- [ ] **6.4** Düzenleme ve kapak görseli (G6). **Test:** Üye rolündeki kullanıcı düzenleyemiyor (403). Body'ye `owner_id` eklenince sahip değişmiyor.
- [ ] **6.5** Davet kodu ve bağlantısı (oluşturma, iptal, süre, limit; `crypto` ile rastgele kod); `/katil/:code` sayfası. G3 limiti uygulanır. **Test:** Süresi dolmuş kod reddediliyor; 15 dakikada 20'den fazla katılma denemesi 429 alıyor.
- [ ] **6.6** Katılım talebi: gönderme, onaylama, reddetme; bildirim gönderilir. G3 limiti uygulanır. **Test:** Aynı alana ikinci bekleyen talep reddediliyor; onaylanınca talep sahibine bildirim gidiyor.
- [ ] **6.7** Üye listesi (üyeler birbirinin e-postasını görmez, G7), rol değiştirme, yardımcı yönetici yetkileri, üye çıkarma. **Test:** Yetki matrisine uyuyor; üye listesi yanıtında başka üyelerin e-postası yok.
- [ ] **6.8** Ayrılma ve sahiplik devri. **Test:** Kurucu ayrılmaya çalışınca 409 alır; devirden sonra ayrılabilir.
- [ ] **6.9** Arşivleme ve silme (soft delete). **Test:** Arşivlenmiş alanda görev oluşturulamıyor.
- [ ] **6.10** `workspace.html` iskeleti: 10 sekme ve role göre menü. **Test:** Mobilde açılır menü çalışıyor.

---

# HAFTA 4 (15–21 Aralık): Görevler ve puanlama

## Faz 7 — Görevler

- [ ] **7.1** Görev oluşturma ve düzenleme (doğrudan atama veya havuz); işlem geçmişi kaydı ve "görev atandı" bildirimi. **Test:** Görev oluşuyor, geçmişte "oluşturuldu" kaydı var, atanan kişiye bildirim gidiyor.
- [ ] **7.2** Görev listesi ve görev detayı. **Test:** Yalnızca o alanın üyeleri görebiliyor; üye olmayan 404 alıyor; başka alandaki bir görevin id'si denenince 404 dönüyor.
- [ ] **7.3** Kabul, ret (gerekçeli), başlatma ve tamamlama; durum makinesi kontrolü. **Test:** İzin verilmeyen geçiş 400 alır; body ile `status` gönderilerek durum değiştirilemiyor.
- [ ] **7.4** Görev havuzu ve koşullu üstlenme. **Test:** Aynı görevi alan ikinci istek 409 alır.
- [ ] **7.5** İptal etme. **Test:** Yalnızca yetkili kişi iptal edebiliyor.
- [ ] **7.6** Yorumlar (ekleme, düzenleme, silme, moderasyon) ve yorum bildirimi. **Test:** Başkasının yorumunu üye silemiyor; `<script>` içeren yorum düz metin görünüyor.
- [ ] **7.7** Ekler (`uploads/private`, G6 kontrolleri ve `/api/files`). G3 limiti uygulanır. **Test:** Üye olmayan kullanıcı dosyayı indiremiyor (404); uzantısı değiştirilmiş sahte dosya reddediliyor.
- [ ] **7.8** İşlem geçmişi görünümü. **Test:** Bütün işlemler listede.
- [ ] **7.9** `filters.js`: metin araması ve 5 filtre; LocalStorage'a kayıt. **Test:** Sayfa yenilenince filtreler korunuyor.

## Faz 8 — Puanlama ve otomatik kontrol

- [ ] **8.1** Tamamlamada puan (transaction içinde). **Test:** "Zor" görev tamamlanınca +20 kaydı yazılıyor.
- [ ] **8.2** `jobs/taskScheduler.js`: gecikme, ceza ve "teslim yaklaşıyor" bildirimi. **Test:** Geçmiş tarihli görev 5 dakika içinde `gecikti` oluyor; iş iki kez çalışsa da tek ceza var.
- [ ] **8.3** Mazeret gönderme, onaylama (ters kayıt) ve reddetme; bildirimler. **Test:** Onaydan sonra net puan sıfırlanıyor.
- [ ] **8.4** Puan sıralaması ve profildeki puan özeti. **Test:** Alanlar arası puanlar karışmıyor.

---

# HAFTA 5 (22–28 Aralık): Dashboard, takvim ve çalışma alanı içerikleri

## Faz 9 — Dashboard ve takvim

- [ ] **9.1** `GET /api/dashboard` ve `dashboard.html` (özet kartları, çalışma alanlarım, yaklaşan görevler, son etkinlikler, hızlı işlemler, puan özeti). **Test:** Kartlar yalnızca kullanıcının kendi görevlerini sayıyor.
- [ ] **9.2** FullCalendar takvimi (gün, hafta, ay; "benim görevlerim" ve "çalışma alanı" filtreleri; tıklayınca detay; görünüm LocalStorage'da). Yalnızca FullCalendar'ın ücretsiz görünümleri kullanılır; premium eklenti yok. **Test:** Görevler doğru tarihlerde görünüyor.

## Faz 10 — Çalışma alanı içerikleri ve moderasyon

- [ ] **10.1** Çalışma alanı duyuruları (CRUD, slug, görsel, düz metin) ve üyelere bildirim. **Test:** Yalnızca üyeler görebiliyor (üye olmayana 404); duyuru site haritasında yok.
- [ ] **10.2** Çalışma alanı galerisi (G6 kontrolleri, `uploads/private`). **Test:** Üye kendi görselini silebiliyor, başkasınınkini silemiyor (403).
- [ ] **10.3** Çalışma alanı Q&A: soru (slug'lı, düz metin), cevap, kabul edilen cevap ve "sorunuza cevap geldi" bildirimi. **Test:** `/sorular/:slug` açılıyor; üye olmayan 404 alıyor; soru slug'ı site haritasında yok.
- [ ] **10.4** Admin çalışma alanı yönetimi. **Test:** Admin bir alanı pasifleştirebiliyor.
- [ ] **10.5** Admin içerik moderasyonu (yorum, soru, cevap, görsel). **Test:** Silinen içerik görünmüyor.

---

# HAFTA 6 (29 Aralık – sunum): Cilalama ve teslim

> **Bu haftada yeni özellik eklenmez.** Yalnızca düzeltme, test ve prova yapılır.

## Faz 11 — Tasarım ve cilalama

- [ ] **11.1** Bütün sayfalar 360 px, 768 px ve 1280 px genişliklerde kontrol edilir. **Test:** Yatay kaydırma yok.
- [ ] **11.2** Boş liste mesajları, spinner'lar, toast'lar, onay modal'ları ve 403/404/500 sayfaları. **Test:** Her listede boş durum görünüyor.
- [ ] **11.3** Bütün kullanıcı çıktılarında XSS kontrolü. **Test:** `<script>` içeren başlık, yorum, ad, duyuru ve soru alanları çalışmadan düz metin olarak görünüyor.

## Faz 12 — Demo verisi ve teslim

- [ ] **12.1** Tam demo seeder'ı (`DATABASE.md` §5). **Test:** `npm run db:reset` sonrasında bütün ekranlar dolu.
- [ ] **12.2** README: kurulum adımları, `.env` açıklaması, demo hesapları (yalnızca geliştirme ortamı için), kriter eşlemesi. **Test:** Temiz bir klasöre README'deki adımlarla kurulabiliyor.
- [ ] **12.3** Güvenlik son kontrolü: `docs/SECURITY.md` §17'deki kontrol listesi bütün uç noktalar için tek tek işaretlenir. Ayrıca `git log` ve depo içeriğinde `.env` veya gizli bilgi olmadığı doğrulanır. **Test:** §17 listesinin bütün maddeleri işaretli; açık kalan madde varsa kullanıcıya raporlandı.
- [ ] **12.4** Sunum senaryosu provası:
  1. Ana sayfa: footer'da sayaçlar ve site haritası.
  2. Kayıt ve giriş: HttpOnly cookie gösterilir.
  3. Çalışma alanı: slug'lı adres ve davet kodu.
  4. Görev: atama, havuz, tamamlama ve puan.
  5. Gecikme cezası, mazeret ve ters kayıt.
  6. Takvim.
  7. Duyuru (slug'lı adres), galeri, Q&A.
  8. Token'sız CSRF isteği → 403.
  9. Yetkisiz admin erişimi → 403; üye olmayanın başka bir çalışma alanına erişimi → 404.
  10. Admin paneli: istatistik ve çevrimiçi listesi.
  11. Mobil görünüm.
  12. Tema ve LocalStorage.

  **Test:** Senaryo baştan sona hatasız oynatılıyor.
- [ ] **12.5** Sunum ortamı provası: Sunum yapılacak bilgisayar, **telefonun mobil veri paylaşımına (hotspot)** bağlanır ve bütün senaryo bir kez de bu bağlantıyla oynatılır. Bootstrap, ikonlar ve FullCalendar CDN'den yüklendiği için bu kontrol önemli. **Test:** Hotspot bağlantısında tasarım ve takvim eksiksiz yükleniyor.

---

## Aşama 2 ve 3 (sunumdan sonra — şimdi YAPILMAYACAK)
Bkz. `docs/PRD.md` §3.
