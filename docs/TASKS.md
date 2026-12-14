# TASKS — Yol Haritası (Aşama 1, 9 günlük plan)

## ▶ ŞU AN KALDIĞIMIZ YER

- **Faz 0 bitti (0.1 – 0.7):** Node/npm/MySQL/Git doğrulandı, Git deposu ve ilk commit, `.env`, `server/app.js` minimal sunucu (`127.0.0.1` dinleme, V32).
- **Gün 1 tamamlandı (1.1 – 1.10, 6 Aralık 2026):**
  - Paket geçişi (`express-session`, `csurf`, `ejs`), klasör temizliği ve `sira_bende` veritabanı kurulumu tamamlandı.
  - `server/config/database.js`, 11 Sequelize modeli (`server/models/`), tüm ilişkiler (`server/models/index.js`), şema eşitleme (`server/scripts/sync.js`) ve demo veri betiği (`server/scripts/seed.js`) yazıldı ve doğrulandı.
  - `seed.js` içinde `ADMIN_EMAIL`, `ADMIN_PASSWORD` ve `DEMO_USER_PASSWORD` zorunlu tutuldu (geri dönüş `||` yok); kod özeti ve `docs/SUNUM_NOTLARI.md` tamamlandı.
- **Gün 2 tamamlandı (2.1 – 2.9, 7 Aralık 2026):**
  - EJS iskeleti (`server/app.js`, `locals`, `AppError`, `flash`, merkezi `errorHandler`, `403`/`404`/`500` sayfaları) ve **"Yapboz" tasarım sistemi** (`main.css`, `theme.js`, `main.js`, `sidebar.ejs`, `topbar.ejs`, cam `footer.ejs`, 3x3 SVG `puzzle-hero.ejs`, `index.ejs`) tamamlandı.
  - Oturum ve güvenlik katmanı tamamlandı: `express-session` (`sb.sid`, `httpOnly`, `sameSite: 'lax'`, 2 saat), `csurf` (`cookie: false`, `_csrf`), `safeRedirect` açık yönlendirme engeli, `POST /giris` hız sınırı (15 dk 10 deneme) + zamanlama saldırısına karşı sahte hash ile sabit süreli `bcrypt.compare`, `bcryptjs` async kayıt (`firstName`/`lastName`, salt 12, `role: 'user'` sabit), `session.regenerate`, CSRF korumalı `POST /cikis`, çift katmanlı `isAuth`/`isAdmin`/`isGuest` koruma bloğu, `views/auth/giris.ejs` ve `views/auth/kayit.ejs` sayfaları ile `SECURITY.md` / `SUNUM_NOTLARI.md` güncellemeleri tamamlandı.
- **Gün 3 tamamlandı (3.1 – 3.9, 7 Aralık 2026):**
  - Veritabanı ve puan altyapısı: `workspaces.category` (`ENUM('ev','proje','ders','seyahat','spor','diger')`) ve `tasks.completed_at` / opsiyonel `due_date` güncellendi (`db:sync`), 14 görevli (3 havuz, 2 gecikmiş, son 7 güne yayılmış tamamlananlar) `seed.js` ve tek merkezli `server/utils/points.js` (`kolay=5, orta=10, zor=20, cok_zor=30`, `Seviye = Math.floor(puan / 300) + 1`) tamamlandı.
  - Çalışma alanları ve üyeler: Türkçe `slugify` (`-2` çakışma desteği, düzenlemede sabit slug), `sequelize.transaction` ile kurucu ataması, `workspaceAccess` (üye olmayana 404, rolü yetmeyene 403), e-postayla üye ekleme, rol değiştirme (`yonetici` ↔ `uye`), üye çıkarma ve alandan ayrılma (tamamlanmamış görevlerin `assigned_to = NULL` olarak havuza düşmesi) tamamlandı.
  - Görevler ve sıralama: Detay sayfasında 3 sütunlu görev panosu (`Atandı` / `Devam Ediyor` / `Tamamlandı`), dinamik `Gecikti` etiketi, IDOR korumalı görev oluşturma/düzenleme/silme ve durum geçişleri (`completed_at` yönetimiyle), filtre çipli `GET /gorevlerim` sayfası, çalışma alanı içi üye puan sıralaması ve `docs/SUNUM_NOTLARI.md` Gün 3 soru-cevapları tamamlandı.
- **Gün 4 tamamlandı (4.1 – 4.5, 8 Aralık 2026):**
  - Yapboz kapak ve tema iyileştirmesi: Üye sayısına (1–8) ve görev tamamlama oranlarına göre bölünen, kategori renk çiftiyle boyanan 3B SVG yapboz kapak yardımcısı (`server/utils/puzzle.js`, `puzzle-cover.ejs`, `workspace-card.ejs`), yumuşak lavanta açık tema yüzeyleri, `theme.js` (`pageshow`/`storage` senkronu) ve `nodemon.json` tamamlandı.
  - Ana sayfa ve dashboard (`GET /`): Girişsiz ziyaretçi açılış sayfası (`puzzle-hero`, "Nasıl Çalışır?" 3 adım) ve girişli kullanıcı dashboard'u (yan menü "Bugün X görevin var / Y gecikmiş" özeti, Toplam Puan ve SVG Seviye halkası, "Unutma!" gecikmiş/yaklaşan görev notu, yapboz kapaklı Çalışma Alanların, Son Etkinlikler, maskot ve mor-gece dağ silüetli Günün Sözü) ile her iki görünümde zorunlu **"Topluluk"** satırı (`community-row.ejs`) tamamlandı.
  - Sayaçlar, çevrimiçi takibi ve site haritası: `sb_visited` çerez yöntemli ziyaretçi sayacı (`visitor_logs`), `visitor_id` ile son 5 dk çevrimiçi üye/misafir takibi (`user_sessions`, 60 sn önbellekli `footer.ejs` kırılımı, çıkışta ve pasif hesap düşürmede `removeOnlineSession`), `/site-haritasi` (HTML) + `/sitemap.xml` (yalnızca herkese açık adresleri içeren XML escape'li dinamik XML) ve `docs/SUNUM_NOTLARI.md` Gün 4 soru-cevapları tamamlandı.
- **Gün 5 tamamlandı (5.1 hariç, 8 Aralık 2026):**
  - Duyurular: herkese açık `/duyurular` (sayfa başı 10, `?sayfa=` doğrulamalı) ve `/duyurular/:slug` (taslak 404, admin için `?onizleme=1`), yapışkan not kartları, "Diğer duyurular"; admin `/admin/duyurular` (liste, yeni, düzenle, silme modalı, yayınla/taslağa al, slug `-2` çakışma desteği ve düzenlemede sabit slug, yazar session'dan).
  - SSS: `/sss` Bootstrap akordeon (yalnızca aktif, `sort_order` sırasıyla); admin `/admin/sss` (liste, yeni, düzenle, silme modalı, aktif/pasif; sıra 0–999 tam sayı).
  - `/admin` minimal panel (Duyuruları/SSS'yi Yönet kartları), `adminRoutes.js` içinde çift katman `isAuth + isAdmin`, seed'e 4 duyuru + 6 SSS, `SUNUM_NOTLARI.md` Gün 5 soru-cevapları.
- **Gün 7 tamamlandı (7.1 – 7.4, 8 Aralık 2026 — Gün 6 kota nedeniyle sonraya alındı):**
  - Herkese açık Soru-Cevap: `/sorular` (en yeni üstte, sayfa başı 10, `?sayfa=` doğrulamalı, baş harf yuvarlaklı yazar, cevap sayısı rozeti, özet, `.sb-empty`) ve `/sorular/:slug` (soru detayı + eskiden yeniye cevaplar, ziyaretçiye güvenli `?url=` dönüşlü giriş bağlantısı).
  - Girişli işlemler ve güvenlik: `GET/POST /sorular/sor` (başlık 10–150, içerik 20–3000, Türkçe `slugify`, `-2` çakışma ve `'sor'` ayrılmış kelime koruması, 15 dk 5 soru hız sınırı), `POST /sorular/:slug/cevap` (5–2000 karakter, 15 dk 15 cevap hız sınırı), `POST /sorular/:id/sil` ve `POST /cevaplar/:id/sil` (yalnızca kendi kaydı veya admin, başkasınınkini silmeye çalışana 403, `ON DELETE CASCADE`, Bootstrap onay modal'ı).
  - Ana sayfa "Son Sorular" kartı ve `/site-haritasi` + `/sitemap.xml` uyumu doğrulandı; `seed.js`'e 3 Türkçe soru + 8 cevap ve `docs/SUNUM_NOTLARI.md`'ye Gün 7 soru-cevapları eklendi.
- **Gün 6 tamamlandı (13 Aralık 2026):**
  - Galeri: `/galeri` (eşit kare ızgara, sayfa başı 24, tam ekran görüntüleyici), `/admin/galeri` (yükle/sil), `gallery_images.description`. Tüm yükleme güvenliği `server/middleware/upload.js` içinde (`memoryStorage`, magic bytes, UUID ad, path traversal korumalı silme, multer → CSRF sırası; galeri 3 MB, avatar 1 MB).
  - Profil: `/profil` (fotoğraf, ad-soyad, e-posta, rol, puan/seviye, alan sayısı), bilgi/şifre (bcrypt.compare + `session.regenerate`, 15 dk 5 deneme)/fotoğraf formları, Ayarlar bölümü (tema + şifre), `users.avatar`, ortak `avatar.ejs` (üst çubuk, üye listeleri, son etkinlikler). Girişte "Beni hatırla" (7 gün / tarayıcı kapanana kadar).
- **Gün 8 tamamlandı (13 Aralık 2026 — bütün 10 resmî hoca kriteri tamamlandı):**
  - `/admin` genel özet: toplam kullanıcı (aktif/pasif), çalışma alanı ve görev sayıları (gizlilik gereği içerik gösterilmez), bugünkü/toplam ziyaretçi, çevrimiçi (üye/misafir), duyuru, SSS, galeri görseli ve soru sayıları; kütüphanesiz ve satır içi `style` kullanmayan son 7 gün SVG yatay ziyaretçi çubukları; 6 yönetim kartı ve tüm admin sayfalarında ortak sekme alt menüsü (`admin/partials/subnav.ejs`).
  - `/admin/kullanicilar`: ad/soyad/e-posta güvenli `LIKE` araması (`?q=`, 100 karakter, joker kaçırmalı), sayfa başı 20 sayfalama, modal onaylı aktif/pasif ve platform rolü (`user ↔ admin`) değiştirme; kendi kendini kilitleme engeli ve transaction kilitli "son aktif admin" koruması (kullanıcı silme yok).
  - `/admin/sorular` (soru moderasyon listesi ve `CASCADE` onay modallı soru silme) ile `/admin/cevrimici` (son 5 dk aktif üyeler, Türkçe göreli zaman + misafir sayısı, IP saklanmaz/gösterilmez) tamamlandı; `SUNUM_NOTLARI.md` Gün 8 soru-cevapları ve "Hoca notları ve projedeki karşılıkları" tablosu eklendi.
- **Gün 9 tamamlandı (1. kısım: 13 Aralık 2026, 2. kısım: 14 Aralık 2026):**
  - **Görev Havuzu bitti:** `tasks.claimed_at` sütunu, `?alan=<slug>` çalışma alanı filtreli `GET /gorev-havuzu` sayfası, yarış durumuna (race condition) karşı tek atomik `UPDATE` çalıştıran `POST /gorev-havuzu/:id/al` (*"Sıra bende!"*) işlemi, çalışma alanı detay panosundaki *"Havuzda"* görev kartlarında *"Sıra bende!"* butonu, ana sayfa `puzzle-hero` süzülen parçasının `/gorev-havuzu` bağlantısı (`aria-label="Görev Havuzu'na git"`) ve Son Etkinlikler'de `claimed_at` tabanlı *"X havuzdan '...' görevini aldı"* olayı tamamlandı.
  - **Üst bar sadeleştirme:** `partials/topbar.ejs` içindeki üst bar arama kutusu (`GET /ara`) ve bildirim zili kaldırıldı; arama, bildirim zili ve rozetler kapsam dışı bırakıldı (`DECISIONS.md` V55).
  - **Takvim bitti:** Kütüphanesiz (`Intl.DateTimeFormat` + `Europe/Istanbul`) `server/utils/calendar.js` yardımcısı, tek sorguyla ayın görevlerini çeken ve `?yil`/`?ay`/`?kapsam`/`?gun` doğrulaması yapan `GET /takvim` sayfası (Pazartesi başlangıçlı erişilebilir `<table>`, kategori renkli görev işaretleri + `+N`, mercan gecikme işareti, soluk tamamlananlar, sağda *"Günün Görevleri"* paneli, `≤576px` dar ekranda yalnızca CSS ile açılan gün gün görev listesi) ve ana sayfa sol alt **Mini Takvim** kartı (ortak `calendar-grid.ejs` ve `calendar-task-item.ejs` partial'larıyla) tamamlandı.
- **Kalan işler:** Son cila turu ve temiz veritabanıyla sunum provası (`README.md` tamamlandı).
- **Bekleyen işler (hocaya danışılacak):** "Beni hatırla" için e-posta çerezi (manuel cookie) eklenmesi hocaya danışılacak.

Her adımda bir **Test** satırı vardır. Test kullanıcıyla birlikte geçmeden adım `[x]` yapılmaz.

> ⚠️ Paket kurma/kaldırma, veritabanı işlemleri (`db:sync`, `db:seed`, veritabanı oluşturma, SQL), dosya silme ve `.env` işlemleri **kullanıcı onayı olmadan yapılmaz** (`AGENTS.md` §5 madde 11). Git işlemlerini kullanıcı yapar; ajan her test edilmiş adımın sonunda yalnızca **commit mesajı önerir** (V33).
>
> 🔒 Güvenlikle ilgili her adımdan önce ilgili doküman (SECURITY, DATABASE, API) baştan sona okunur ve belirtilir.
>
> 📚 **Her günün sonunda:** (1) o günün özelliği için örnek veri `server/scripts/seed.js`'e eklenir, (2) ajan o gün yazılan kodu dosya dosya, basit Türkçeyle anlatır, (3) `docs/SUNUM_NOTLARI.md` dosyasına "olası hoca soruları ve cevapları" eklenir (V47). Bir günün işi erken biterse **kullanıcı onayıyla** sonraki günün işine geçilir.

---

## Takvim (V34, V50, V51)

Toplam **9 çalışma günü** + son kontrol/prova oturumu. Sunum **21 Aralık 2026 haftası**. Hocanın resmî 10 kriteri (`PRD.md` §9) her şeyden önce gelir ve **Gün 8 sonunda eksiksiz tamamlanmış olur**.

| Gün | İş | Kazanılan hoca kriteri |
|---|---|---|
| 1 | Veritabanı (11 model, ilişkiler, `db:sync`, `db:seed`) | (altyapı — tamamlandı) |
| 2 | Tasarım sistemi ("Yapboz") + kayıt/giriş/çıkış + CSRF | CSRF, Yetkilendirme (temel), Tasarım-Düzen-Emek (temel) |
| 3 | Çalışma alanı, görevler, puan + yeni DB alanları (`category`, `completed_at`) | Projenin özü, Slugify (çalışma alanı), Yetkilendirme (`workspaceAccess`) |
| 4 | Ana sayfa (dashboard) + ziyaretçi açılış sayfası + ziyaretçi sayacı + çevrimiçi sayısı + site haritası (`/site-haritasi`, `/sitemap.xml`) + footer sayıları | Ziyaretçi Sayacı, Online Kullanıcı Sayısı, Site Map |
| 5 | Duyurular ve SSS (+ ana sayfadaki "Son Duyurular" kartı dolar) | Duyuru-Haber Modülü, Slugify (duyuru), Soru-Cevap (SSS) |
| 6 | Galeri (admin yükleme, tam ekran, ok/klavye) + profil fotoğrafı (+ ana sayfadaki "Galeriden" kartı dolar) | Resim Galerisi |
| 7 | Soru-cevap (+ ana sayfadaki "Son Sorular" kartı dolar) | Soru-Cevap (tam), Slugify (soru) |
| 8 | Admin paneli (**bütün 10 hoca kriteri burada bitmiş olmalı**) | Admin Panel ve Kullanıcı Yetkilendirmesi (10/10 kriter tamam) |
| 9 | Ek tam gün: Görev Havuzu, arama, bildirim zili, rozetler, takvim (takvim en son) | (Ek özellikler — resmî kriter değil; Tasarım, Düzen, Emek katkısı) |
| Sonra | `README.md`, temiz veritabanıyla prova (`db:sync` + `db:seed`) | Tasarım, Düzen, Emek (teslim hazırlığı) |

---

## Biten işler

- [x] Tasarım ve ilk planlama (eski 20 tablolu taslak, tarihçe `DECISIONS.md`'de)
- [x] **Faz 0** — **0.1** kurulum doğrulaması · **0.2** `git init`, `npm init`, `.gitignore` · **0.3** 16 paket kuruldu (npm audit 8 moderate, V31) · **0.4** klasör yapısı ve `.sequelizerc` · **0.5** `.env` (kullanıcı oluşturdu) · **0.6** `server/app.js` minimal (V32) · **0.7** ilk commit, `main` dalı, push (kullanıcı yaptı)
- [x] Doküman güncellemesi (V34-V49): 5 Aralık 2026
- [x] Yapboz tasarım sistemi ve 9 günlük takvim güncellemesi (V50-V54): 7 Aralık 2026

---

# GÜN 1 — Veritabanı

Başlamadan önce `DATABASE.md` ve `SECURITY.md` §8 baştan sona okunur.

- [x] **1.1** Paket değişikliği (**onaylandı ve tamamlandı**). Kaldırıldı: `jsonwebtoken`, `csrf-csrf`, `sequelize-cli`, `cors`. Kuruldu: `ejs@7.0.2`, `express-session@1.19.0`, `csurf@1.11.0`. `csurf` deprecated uyarısı ve `6 vulnerabilities (2 low, 4 moderate)` `SECURITY.md` §4'e bilinen risk olarak eklendi (`npm audit fix --force` çalıştırılmadı). `package.json` scripts: `db:sync`, `db:seed` eklendi. **Test:** `npm ls --depth=0` yeni listeyi gösteriyor.
- [x] **1.2** Eski boş klasörlerin ve dosyaların silinmesi (**onaylandı ve tamamlandı**): `client/` (tamamı), `server/services`, `server/jobs`, `server/migrations`, `server/seeders`, `.sequelizerc`, `uploads/private`, `uploads/public/avatars` silindi (`server/config` `database.js` için korundu). `.gitignore` yükleme klasörleri için güncellendi. **Test:** Ağaç `ARCHITECTURE.md` §3 ile eşleşiyor.
- [x] **1.3** MySQL'de `sira_bende` veritabanı `utf8mb4` (`utf8mb4_unicode_ci`) ile kullanıcı tarafından MySQL Workbench'te oluşturuldu. **Test:** `SHOW DATABASES` içinde görünüyor.
- [x] **1.4** `server/config/database.js`: Sequelize örneği (`.env`'den okur, `timezone: '+03:00'`, `underscored: true`, log kapalı). Bağlantı `authenticate()` ile test edilir (değer basılmaz). **Test:** "Veritabanı bağlantısı başarılı" yazar; yanlış şifrede şifre çıktıda görünmeden anlaşılır hata (kullanıcı kararıyla yanlış şifre testi atlandı).
- [x] **1.5** Modeller: `User`, `Workspace`, `WorkspaceMember`, `Task` (`validate` kurallarıyla; `tableName`, `underscored: true`; `defaultScope` ile `password_hash` hariç, V44 gereği `paranoid` yok). **Test:** Dosyalar hatasız yükleniyor.
- [x] **1.6** Modeller: `Announcement`, `GalleryImage`, `Faq`, `Question`, `Answer`. **Test:** Aynı.
- [x] **1.7** Modeller: `UserSession`, `VisitorLog`; `models/index.js` içinde bütün ilişkiler (`DATABASE.md` "Association") ve `onDelete`/`onUpdate` kuralları. **Test:** Örnek bir `include` sorgusu hatasız (sync'ten sonra).
- [x] **1.8** `server/scripts/sync.js` (`sync({ alter: true })`, `db:sync`). **Çalıştırmadan önce onay.** **Test:** 11 tablo oluştu; `SHOW CREATE TABLE tasks` içinde `SET NULL` ve `CASCADE` kuralları görünüyor; `db:sync` ikinci kez çalışınca hata yok.
- [x] **1.9** `server/scripts/seed.js` (`bulkCreate`, `db:seed`): admin (`ADMIN_EMAIL`/`ADMIN_PASSWORD`), 5 demo kullanıcı (`DEMO_USER_PASSWORD`, parola koda yazılmaz ve `||` ile geri dönüş yapılmaz, V49), 2 çalışma alanı, birkaç görev. **Çalıştırmadan önce onay.** **Test:** Admin ile ve demo kullanıcıyla ileride giriş yapılabilecek biçimde hash'li kayıtlar var; şifreler tabloda düz metin değil.
- [x] **1.10** Gün sonu: kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 2 — Tasarım sistemi ("Yapboz") + kayıt/giriş/çıkış + CSRF

Başlamadan önce `SECURITY.md` §2-§6, §9, §10, §14 ve `API.md` baştan sona okunur.

- [x] **2.1** `server/app.js` temel kurulum: EJS (`view engine`, `views` klasörü), `public/` ve `/uploads` statik dosyaları, gövde okuyucular (100 KB), `cookie-parser`, `helmet` CSP, `/favicon.ico` 204. **Test:** Sayfa açılıyor; `X-Powered-By` yok; CDN'ler yükleniyor.
- [x] **2.2** `errorHandler`, `AppError`, 404 yedek rotası, `errors/` (403/404/500) görünümleri, flash (`toast`) altyapısı ve `res.locals` middleware'i. **Test:** Olmayan adres 404 sayfası; 500 sayfasında stack yok.
- [x] **2.3** İlk EJS iskeleti ve tema anahtarı (`partials/head`, `navbar`, `footer`, `toast`, `main.css`, `main.js`, `theme.js` / `sb_theme`). **Test:** Tema kalıcı, sayfa çalışıyor.
- [x] **2.4a** Tasarım sistemi **A Aşaması**: doküman güncellemeleri (`PRD`, `TASKS`, `DECISIONS`, `DATABASE`, `UI_GUIDELINES`), `main.css` koyu/açık tema değişkenleri ve hazır sınıflar (`.sb-card`, `.sb-btn-primary`, `.sb-btn-ghost`, `.sb-progress`, `.sb-chip`, `.sb-avatar`, `.sb-empty`), Google Fonts (`Plus Jakarta Sans`, `Caveat`) ve Helmet CSP güncellemesi.
- [x] **2.4b** Tasarım sistemi **B Aşaması**: `sidebar.ejs`, `topbar.ejs`, cam görünümlü `footer.ejs`, `puzzle-hero.ejs` (3x3 SVG yapboz ve süzülen parça), `index.ejs` karşılama iskeleti, animasyonlar (`prefers-reduced-motion` uyumlu), 403/404/500 sayfalarının yeni çerçeveye uyarlanması ve geçici `/__test/*` rotalarının temizlenmesi. **Test:** Açık/koyu tema, 360 px mobil menü ve SVG yapboz hatasız görünüyor.
- [x] **2.5** `express-session` ve `csurf` kurulumu (session'dan sonra, `cookie: false`, multipart istisnası notu) ve `_csrf` alanı. **Test:** Token'sız POST 403 alır, token'lı geçer.
- [x] **2.6** Kayıt: validator (`firstName`, `lastName`, `email`, `password`, `passwordConfirm`), controller, `bcryptjs` (salt 12, async), cam kartlı `views/auth/kayit.ejs` sayfası (yan menüsüz, footer'lı). Parola kuralı G1. **Test:** Kullanıcı oluşur; şifre hash'li; 7 karakterlik veya rakamsız parola reddedilir; aynı e-posta ikinci kez reddedilir; body'ye `role=admin` eklenince rol `'user'` kalır.
- [x] **2.7** Giriş: `regenerate`, session'a `userId`, `role`, `name`; `rateLimiters` (`POST /giris` 15 dakikada 10 deneme sınırı); sahte hash ile sabit zamanlı `bcrypt.compare`; `safeRedirect` `?url=` yönlendirmesi (`/`, `//` yok, `/\` yok, `:` yok) ve `views/auth/giris.ejs`. **Test:** Yanlış e-posta ve yanlış şifre aynı mesajı verir; 11. deneme 429; `?url=//google.com` yok sayılır.
- [x] **2.8** `isAuth`, `isGuest`, `isAdmin` (`app.js` içinde rotalardan önce çift katmanlı önek koruması), çıkış (`POST /cikis`, `session.destroy()`, `clearCookie('sb.sid')`), sidebar ve topbar profil açılır menüsü oturum durumu. **Test:** Girişsiz `/profil` → `/giris?url=%2Fprofil`; çıkıştan sonra korumalı sayfa girişe yönlenir; admin ve normal kullanıcı menü farkı çalışır.
- [x] **2.9** Gün sonu: seed demo hesaplarıyla giriş uyumu kontrolü, kod anlatımı, `SECURITY.md` ve `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 3 — Çalışma alanı, görevler, puan + yeni DB alanları

Başlamadan önce `BUSINESS_RULES.md`, `DATABASE.md` ve `SECURITY.md` §5 baştan sona okunur.

- [x] **3.1** Yeni DB alanları (onayla `db:sync`): `workspaces.category` (`ENUM('ev','proje','ders','seyahat','spor','diger')`, varsayılan `'diger'`) ve `tasks.completed_at` (`DATETIME`, null olabilir) kontrolü. **Test:** `db:sync` hatasız tamamlanır.
- [x] **3.2** Çalışma alanı oluşturma (kategori seçimi, `slugify` ile Türkçe slug, çakışmada `-2`, oluşturan `kurucu`) ve kategori renk şeritli listeleme (üye sayısına göre bölünen yapboz kapak Gün 4'te). **Test:** Listede görünüyor; aynı ad `-2` alıyor.
- [x] **3.3** `workspaceAccess` middleware'i. **Test:** Üye olmayan 404; yetkisi yetmeyen üye 403.
- [x] **3.4** E-postayla üye ekleme, rol değiştirme (`yonetici` ↔ `uye`), üye çıkarma ve alandan ayrılma (tamamlanmamış görevlerin havuza düşmesi). **Test:** Olmayan e-posta anlaşılır hata; aynı kişi iki kez eklenemez; üye bu rotada 403; üye listesinde başkasının e-postası görünmüyor.
- [x] **3.5** Görev oluşturma ve düzenleme (dropdown yalnızca alanın üyeleri + Havuza bırak; zorluk; opsiyonel son tarih). **Test:** Başka alandan kullanıcı atanamıyor.
- [x] **3.6** Çalışma alanı detayı (3 sütun görev panosu: Atandı / Devam Ediyor / Tamamlandı), "Gecikti" etiketi ve `/gorevlerim` filtreli görev listesi. **Test:** Süresi geçmiş görevde etiket; başka alanın görev id'si 404.
- [x] **3.7** Durum değiştirme (`atandi ↔ devam_ediyor ↔ tamamlandi`, tamamlanınca `completed_at` yazılır, geri alınınca `NULL` olur) ve Bootstrap modal onaylı görev silme. **Test:** Yetkisiz üye 403; body ile `status` gönderilerek adım atlanamaz; `uye` rolü başkasına ait görevi silemez.
- [x] **3.8** Puan hesabı (`server/utils/points.js`), seviye (`Math.floor(puan / 300) + 1`) ve çalışma alanı üye puan sıralaması (yapboz kapak doluluğu Gün 4'te, profil puan özeti Gün 6'da). **Test:** "Zor" görev tamamlanınca +20; geri alınınca düşer; alanlar arası puan karışmıyor.
- [x] **3.9** Gün sonu: seed (kategorili çalışma alanları ve 14 çeşitlendirilmiş görev), kod özeti, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 4 — Ana sayfa (dashboard) + ziyaretçi açılış sayfası + sayaçlar + çevrimiçi + site haritası

- [x] **4.1** `visitorTracker` ve ziyaretçi sayacı (`visitor_logs`), çevrimiçi sayısı (`user_sessions.last_seen_at`, son 5 dk) ve footer'daki gerçek sayıların bağlanması. **Test:** Sayfa yenilenince ziyaretçi sayısı artmıyor, farklı tarayıcıda artıyor; statik dosya isteği saymıyor; 5 dk sonra çevrimiçi düşüyor.
- [x] **4.2** Giriş yapmamış ziyaretçi açılış sayfası (`/`): tanıtım + Giriş/Kayıt + `puzzle-hero` + en altta "Topluluk" satırı ("Son Duyurular", "Galeriden", "Son Sorular"; veri yoksa `.sb-empty`). **Test:** Girişsiz `/` düzgün görünüyor; 360 px uyumlu.
- [x] **4.3** Giriş yapmış kullanıcı dashboard sayfası (`/`): yan menüde "Bugün X görevin var" kartı, Toplam Puan ve Seviye halkası, Çalışma Alanların (yapboz kapaklı kartlar + Yeni Oluştur kartı), Son Etkinlikler (`created_at`/`completed_at`'ten), sağ sütun ("Unutma!" notu, Başarıların rozet yer tutucusu/hesabı, maskot/motivasyon kartı) ve en altta zorunlu "Topluluk" satırı. **Test:** Kullanıcı verileriyle hatasız açılıyor; boş listelerde `.sb-empty` var.
- [x] **4.4** `/site-haritasi` (HTML) ve `/sitemap.xml` (dinamik XML). **Test:** XML geçerli; yalnızca herkese açık adresler var (çalışma alanı ve görev adresleri yok).
- [x] **4.5** Gün sonu: kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi (`visitor_logs` ve `user_sessions` yalnızca gerçek kayıtları sayması için seed'de boş bırakıldı).

---

# GÜN 5 — Duyurular ve SSS

Başlamadan önce `SECURITY.md` §7, §11 ve `DATABASE.md` baştan sona okunur.

- [~] **5.1** _(Kullanıcı kararıyla Gün 6'ya ertelendi: duyurularda görsel yok, `slug.js` olduğu gibi yeniden kullanıldı; `upload` middleware'i galeriyle birlikte yazılacak.)_ `utils/slug.js` (ortak/genişletilmiş kontrol) ve `upload` middleware'i (`memoryStorage`, magic bytes, rastgele ad, 5 MB sınır) + yükleme rate limiter'ı. **Test:** `.jpg` yapılmış `.txt` reddedilir ve diske yazılmaz; 5 MB üstü reddedilir.
- [x] **5.2** Admin duyuru yönetimi (liste, oluştur, düzenle, sil, yayın durumu; `upload → csurf` sırası). **Test:** Admin olmayan 403; `<script>` içeren içerik düz metin görünüyor.
- [x] **5.3** Herkese açık `/duyurular` listesi, `/duyurular/:slug` detay sayfası ve ana sayfadaki **"Son Duyurular"** kartının gerçek verilerle doldurulması. **Test:** Taslak görünmüyor; slug açılıyor; ana sayfa kartında son 3 duyuru görünüyor.
- [x] **5.4** Admin SSS yönetimi ve `/sss` (veya ilgili SSS görünümü) açılır-kapanır akordeon sayfası. **Test:** Pasif SSS görünmüyor.
- [x] **5.5** Gün sonu: seed (yayınlanmış/taslak duyurular, aktif/pasif SSS), kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 6 — Galeri + profil fotoğrafı

- [x] **6.1** Admin galeri yönetimi (yükleme, silme; kayıt silinince dosya da diskten silinir). **Test:** Sahte resim reddedilir; silinince dosya diskten gider.
- [x] **6.2** `/galeri` cam kart ızgarası, tam ekran görüntüleyici (`gallery.js`: ileri-geri butonları, klavye sol/sağ okları, Esc) ve ana sayfadaki **"Galeriden"** kartının son 4 görselle doldurulması. **Test:** Oklar, butonlar ve Esc çalışıyor; boş galeride `.sb-empty` görünüyor.
- [x] **6.3** `users.avatar` alanı (onayla `db:sync`) ve profil fotoğrafı yükleme (`memoryStorage` + magic bytes + `upload → csurf`); topbar/profil/üye yuvarlaklarında varsa avatar, yoksa renkli baş harf (`.sb-avatar`) gösterimi. **Test:** Geçerli görsel yükleniyor, sahte dosya reddediliyor.
- [x] **6.4** Gün sonu: seed (örnek galeri kayıtları), kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 7 — Soru-Cevap (8 Aralık 2026 — Gün 6'dan önce tamamlandı)

- [x] **7.1** Soru oluşturma (`GET/POST /sorular/sor`, Türkçe slug + `-2` çakışma + 15 dk 5 soru hız sınırı), `/sorular` listesi (sayfa başı 10), `/sorular/:slug` detay sayfası ve ana sayfadaki **"Son Sorular"** kartı ile `/sitemap.xml` uyumu. **Test:** Ziyaretçi okur ama soramaz; slug'lı adres açılır.
- [x] **7.2** Cevap yazma (`POST /sorular/:slug/cevap`, 5–2000 karakter, 15 dk 15 cevap hız sınırı). **Test:** Ziyaretçi cevap yazamaz (girişe yönlenir).
- [x] **7.3** Kullanıcının yalnızca kendi soru/cevabını (admin'in ise tümünü) silmesi (`POST /sorular/:id/sil`, `POST /cevaplar/:id/sil`, Bootstrap onay modal'ı ve `CASCADE`). **Test:** Başkasının sorusunu/cevabını silmeye çalışınca 403 döner.
- [x] **7.4** Gün sonu: seed (3 soru ve 8 cevap), kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 8 — Admin paneli (10 hoca kriterinin tamamlandığı gün)

- [x] **8.1** `/admin` yerleşimi: üstte sayı kartları (kullanıcı, çalışma alanı, görev, bugünkü/toplam ziyaretçi, çevrimiçi, duyuru, SSS, galeri, soru) ve son 7 gün SVG ziyaretçi çubukları, altta yönetim kartları ve ortak sekme alt menüsü. **Test:** Admin olmayan 403.
- [x] **8.2** Kullanıcı listesi (`?q=` güvenli arama, sayfalama), aktif/pasif yapma ve platform rolü (`user ↔ admin`) değiştirme. **Test:** Pasif yapılan kullanıcının açık oturumu ilk istekte düşer; admin kendini pasifleştiremez/düşüremez; son aktif admin korunur.
- [x] **8.3** Çevrimiçi kullanıcı/misafir listesi (`/admin/cevrimici`). **Test:** Footer sayısıyla tutarlı; IP tutulmaz/gösterilmez.
- [x] **8.4** Soru moderasyonu (`/admin/sorular`, silme + `CASCADE`) ve duyuru/galeri/SSS yönetim sayfalarının ortak alt menüyle bütünleştirilmesi. **Test:** Silinen içerik görünmüyor; bütün 10 resmî hoca kriteri arayüzde çalışır ve görünür durumda.
- [x] **8.5** Gün sonu: seed kontrolü, kod anlatımı, `SUNUM_NOTLARI.md` (+ hoca notları karşılık tablosu), commit mesajı önerisi.

---

# GÜN 9 — Ek tam gün: Görev Havuzu, arama, bildirim zili, rozetler, takvim

> Not: Bu gündeki maddeler resmî 10 hoca kriterine dahil **değildir**; ek özelliktir (V54). Takvim en son yapılır.

- [x] **9.1** Görev Havuzu (`tasks.claimed_at`, `assigned_to IS NULL` görev oluşturma, `?alan=<slug>` filtreli `/gorev-havuzu` listesi, çalışma alanı panosu *"Sıra bende!"* butonu, `puzzle-hero` süzülen parça bağlantısı, Son Etkinlikler `claimed_at` olayı ve yarış durumuna karşı tek atomik `UPDATE` ile *"Sıra bende!"* üstlenme işlemi). **Test:** Üstlenilen görev kullanıcıya geçer; ikinci kez alınamaz (`db:sync` ile doğrulanır).
- [~] **9.2** ~~Üst bardaki site içi arama (`GET /ara?q=`)~~ — Kapsam dışı bırakıldı (`topbar.ejs`'ten kaldırıldı, `DECISIONS.md` V55).
- [~] **9.3** ~~Üst bardaki bildirim zili~~ — Kapsam dışı bırakıldı (`topbar.ejs`'ten kaldırıldı, `DECISIONS.md` V55).
- [~] **9.4** ~~Rozetler~~ — Kapsam dışı bırakıldı (`DECISIONS.md` V55).
- [x] **9.5** Takvim (en son: `/takvim` ve dashboard ay görünümü + bugünün görevleri). **Test:** Görevler teslim gününde görünür.
- [x] **9.6** Gün sonu: seed kontrolü, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# Sonra — README, son kontrol ve prova

- [ ] **S.1** Bütün sayfalar 360 px, 768 px ve 1280 px'te; açık ve koyu temada kontrol edilir. **Test:** Yatay kaydırma yok, kontrast okunaklı.
- [ ] **S.2** Boş liste mesajları (`.sb-empty`), toast'lar, onay modal'ları, 403/404/500 sayfaları ve XSS kontrolü (`<script>` içeren girdiler düz metin).
- [ ] **S.3** Güvenlik son kontrolü: `SECURITY.md` §16 listesi bütün rotalar için işaretlenir; `npm audit` yeniden çalıştırılır (V31, V38); depoda `.env` yok.
- [x] **S.4** `README.md`: kurulum, `.env` açıklaması, `npm run db:sync` ve `db:seed`, demo hesapları, 10 hoca kriteri eşlemesi.
- [ ] **S.5** Temiz veritabanıyla `db:sync` + `db:seed` ve baştan sona sunum provası + `SUNUM_NOTLARI.md` son gözden geçirme.
- [ ] **S.6** _(Bekleyen — hocaya danışılacak)_ "Beni hatırla" için e-posta çerezi (manuel cookie) eklenmesi.

---

## Aşama 2 ve 3 (sunumdan sonra — şimdi YAPILMAYACAK)
Bkz. `docs/PRD.md` §3 ve §4.
