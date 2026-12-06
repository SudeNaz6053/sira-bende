# TASKS — Yol Haritası (Aşama 1, 8 günlük plan)

## ▶ ŞU AN KALDIĞIMIZ YER

- **Gün 1 adımları (1.1, 1.2, 1.3, 1.4) tamamlandı (6 Aralık 2026):**
  - Eski paketler (`jsonwebtoken`, `csrf-csrf`, `sequelize-cli`, `cors`) kaldırıldı; `express-session@1.19.0`, `csurf@1.11.0` ve `ejs@7.0.2` kuruldu; `package.json` içine `db:sync` ve `db:seed` eklendi (`csurf` deprecated ve 6 vulnerability bilinen risk olarak `SECURITY.md`'ye işlendi).
  - Kullanılmayan klasörler ve `.sequelizerc` silindi (`server/config` korundu), `.gitignore` yükleme klasörlerine göre güncellendi.
  - `sira_bende` veritabanı (`utf8mb4_unicode_ci`) MySQL Workbench'te oluşturuldu.
  - `server/config/database.js` yazıldı ve `authenticate()` testi doğrulandı.
- **Sıradaki iş: Gün 1, Adım 1.5 – 1.8 doğrulaması** (11 model, `server/models/index.js` ilişkileri ve `server/scripts/sync.js` yazıldı; kullanıcı tarafından `npm run db:sync` çalıştırılıp test edilecek, ardından `seed.js`'e geçilecek).
- **Faz 0 bitti (0.1-0.7):** Node/npm/MySQL/Git doğrulandı, Git deposu ve ilk commit, `.env`, `server/app.js` minimal sunucu (`127.0.0.1` dinleme, V32).
- **Henüz yok:** `server/scripts/seed.js`, rotalar, görünümler.
- **Not:** `.env` ve `.env.example` yeni isimlendirmeyle (`SESSION_SECRET`; `JWT_EXPIRES_IN` ve `CSRF_SECRET` kaldırıldı) hazır. `server/app.js` yeni zorunlu değişken listesiyle açılır.

Her adımda bir **Test** satırı vardır. Test kullanıcıyla birlikte geçmeden adım `[x]` yapılmaz.

> ⚠️ Paket kurma/kaldırma, veritabanı işlemleri (`db:sync`, `db:seed`, veritabanı oluşturma, SQL), dosya silme ve `.env` işlemleri **kullanıcı onayı olmadan yapılmaz** (`AGENTS.md` §5 madde 11). Git işlemlerini kullanıcı yapar; ajan her test edilmiş adımın sonunda yalnızca **commit mesajı önerir** (V33).
>
> 🔒 Güvenlikle ilgili her adımdan önce ilgili doküman (SECURITY, DATABASE, API) baştan sona okunur ve belirtilir.
>
> 📚 **Her günün sonunda:** (1) o günün özelliği için örnek veri `server/scripts/seed.js`'e eklenir, (2) ajan o gün yazılan kodu dosya dosya, basit Türkçeyle anlatır, (3) `docs/SUNUM_NOTLARI.md` dosyasına "olası hoca soruları ve cevapları" eklenir (V47). Bir günün işi erken biterse **kullanıcı onayıyla** sonraki günün işine geçilir.

---

## Takvim (V34)

2,5 hafta, haftada 3 gün, günde ~3 saat = 8 çalışma günü. Sunum **28 Aralık haftasında**. Gün tarihleri kullanıcı tarafından belirlenir; **sıra değişmez**.

| Gün | İş | Kazanılan hoca kriteri |
|---|---|---|
| 1 | Veritabanı | (altyapı) |
| 2 | Giriş/kayıt/çıkış + EJS iskeleti | CSRF, Yetkilendirme (temel) |
| 3 | Ana sayfa, ziyaretçi sayacı, çevrimiçi, tema, site haritası | Ziyaretçi Sayacı, Online, Site Map |
| 4 | Duyurular + SSS | Duyuru-Haber, Slugify, Soru-Cevap (SSS) |
| 5 | Galeri | Resim Galerisi |
| 6 | Soru-Cevap | Soru-Cevap (tam) |
| 7 | Admin paneli | Admin Panel |
| 8 | Çalışma alanı, üye ekleme, görevler, puan | Projenin özü |
| + | Son kontrol ve prova (kısa oturum) | Tasarım, Düzen, Emek |

**Zaman kalırsa:** dashboard, aylık takvim. **Kapsam dışı:** `PRD.md` §4.

---

## Biten işler

- [x] Tasarım ve ilk planlama (eski 20 tablolu taslak, tarihçe `DECISIONS.md`'de)
- [x] **Faz 0** — **0.1** kurulum doğrulaması · **0.2** `git init`, `npm init`, `.gitignore` · **0.3** 16 paket kuruldu (npm audit 8 moderate, V31) · **0.4** klasör yapısı ve `.sequelizerc` · **0.5** `.env` (kullanıcı oluşturdu) · **0.6** `server/app.js` minimal (V32) · **0.7** ilk commit, `main` dalı, push (kullanıcı yaptı)
- [x] Doküman güncellemesi (V34-V49): 5 Aralık 2026

---

# GÜN 1 — Veritabanı

Başlamadan önce `DATABASE.md` ve `SECURITY.md` §8 baştan sona okunur.

- [x] **1.1** Paket değişikliği (**onaylandı ve tamamlandı**). Kaldırıldı: `jsonwebtoken`, `csrf-csrf`, `sequelize-cli`, `cors`. Kuruldu: `ejs@7.0.2`, `express-session@1.19.0`, `csurf@1.11.0`. `csurf` deprecated uyarısı ve `6 vulnerabilities (2 low, 4 moderate)` `SECURITY.md` §4'e bilinen risk olarak eklendi (`npm audit fix --force` çalıştırılmadı). `package.json` scripts: `db:sync`, `db:seed` eklendi. **Test:** `npm ls --depth=0` yeni listeyi gösteriyor.
- [x] **1.2** Eski boş klasörlerin ve dosyaların silinmesi (**onaylandı ve tamamlandı**): `client/` (tamamı), `server/services`, `server/jobs`, `server/migrations`, `server/seeders`, `.sequelizerc`, `uploads/private`, `uploads/public/avatars` silindi (`server/config` `database.js` için korundu). `.gitignore` yükleme klasörleri için güncellendi. **Test:** Ağaç `ARCHITECTURE.md` §3 ile eşleşiyor.
- [x] **1.3** MySQL'de `sira_bende` veritabanı `utf8mb4` (`utf8mb4_unicode_ci`) ile kullanıcı tarafından MySQL Workbench'te oluşturuldu. **Test:** `SHOW DATABASES` içinde görünüyor.
- [x] **1.4** `server/config/database.js`: Sequelize örneği (`.env`'den okur, `timezone: '+03:00'`, `underscored: true`, log kapalı). Bağlantı `authenticate()` ile test edilir (değer basılmaz). **Test:** "Veritabanı bağlantısı başarılı" yazar; yanlış şifrede şifre çıktıda görünmeden anlaşılır hata (kullanıcı kararıyla yanlış şifre testi atlandı).
- [ ] **1.5** Modeller: `User`, `Workspace`, `WorkspaceMember`, `Task` (`validate` kurallarıyla; `tableName`, `underscored: true`; `defaultScope` ile `password_hash` hariç, V44 gereği `paranoid` yok). **Test:** Dosyalar hatasız yükleniyor.
- [ ] **1.6** Modeller: `Announcement`, `GalleryImage`, `Faq`, `Question`, `Answer`. **Test:** Aynı.
- [ ] **1.7** Modeller: `UserSession`, `VisitorLog`; `models/index.js` içinde bütün ilişkiler (`DATABASE.md` "Association") ve `onDelete`/`onUpdate` kuralları. **Test:** Örnek bir `include` sorgusu hatasız (sync'ten sonra).
- [ ] **1.8** `server/scripts/sync.js` (`sync({ alter: true })`, `db:sync`). **Çalıştırmadan önce onay.** **Test:** 11 tablo oluştu; `SHOW CREATE TABLE tasks` içinde `SET NULL` ve `CASCADE` kuralları görünüyor; `db:sync` ikinci kez çalışınca hata yok.
- [ ] **1.9** `server/scripts/seed.js` (`bulkCreate`, `db:seed`): admin (`ADMIN_EMAIL`/`ADMIN_PASSWORD`), 5 demo kullanıcı (parola koda yazılmaz, V49), 2 çalışma alanı, birkaç görev. **Çalıştırmadan önce onay.** **Test:** Admin ile ve demo kullanıcıyla ileride giriş yapılabilecek biçimde hash'li kayıtlar var; şifreler tabloda düz metin değil.
- [ ] **1.10** Gün sonu: kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 2 — Giriş, kayıt, çıkış ve EJS iskeleti

Başlamadan önce `SECURITY.md` §2-§6, §9, §14 ve `API.md` baştan sona okunur.

- [ ] **2.1** `server/app.js`: EJS (`view engine`, `views` klasörü), `public/` statik dosyaları, `express-session`, gövde okuyucular (100 kb), `cookie-parser`, `helmet` (CSP: yalnızca Bootstrap CDN'leri). **Test:** Sayfa açılıyor; `X-Powered-By` yok; CDN'ler yükleniyor.
- [ ] **2.2** `errorHandler`, `AppError`, 404 yedek rotası, `errors/` görünümleri, flash (toast) altyapısı ve `res.locals` middleware'i. **Test:** Olmayan adres 404 sayfası; bilerek hata fırlatınca 500 sayfasında stack yok.
- [ ] **2.3** EJS iskeleti: `partials/head`, `navbar`, `footer` (sayaç alanları sonra dolacak), `toast`; `public/css/main.css` (tek ana renk). **Test:** 360 px'te düzgün görünüyor.
- [ ] **2.4** `csurf` kurulumu (session'dan sonra, multipart istisnası notu) ve `_csrf` alanı. **Test:** Token'sız POST 403 alır, token'lı geçer.
- [ ] **2.5** Kayıt: validator, controller, `bcryptjs`, kayıt sayfası. Parola kuralı G1. **Test:** Kullanıcı oluşur; şifre hash'li; 7 karakterlik veya rakamsız parola reddedilir; aynı e-posta ikinci kez reddedilir.
- [ ] **2.6** Giriş: `regenerate`, session'a `userId`, `role`, `name`; `rateLimiters` (15 dk 10); `?url=` yönlendirmesi (yalnızca `/` ile başlayan). **Test:** Yanlış e-posta ve yanlış parola aynı mesajı verir; 11. deneme 429; `?url=https://kotu.com` ve `?url=//kotu.com` yok sayılır.
- [ ] **2.7** `isAuth`, `isAdmin`, çıkış (`POST /cikis`, `session.destroy()`), navbar oturum durumu. **Test:** Girişsiz `/profil` → `/giris?url=/profil`, girişten sonra `/profil`'e dönülür; çıkıştan sonra geri tuşuyla korumalı sayfa açılmıyor; pasif kullanıcı giriş yapamıyor.
- [ ] **2.8** Profil: ad-soyad ve şifre değiştirme (mevcut şifre ile). **Test:** Yanlış mevcut şifre reddedilir; body'ye `role=admin` eklenince rol değişmez.
- [ ] **2.9** Gün sonu: seed'e örnek veri, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 3 — Ana sayfa, sayaçlar, çevrimiçi, tema, site haritası

- [ ] **3.1** Ana sayfa iskeleti (tanıtım, duyuru/galeri/SSS bölümleri için yer, boş durum mesajları). **Test:** Girişsiz görünüyor; 360 px düzgün.
- [ ] **3.2** `visitorTracker` ve ziyaretçi sayacı (`visitor_logs`), footer'da gösterim. **Test:** Sayfa yenilenince sayı artmıyor; farklı tarayıcıda artıyor.
- [ ] **3.3** Çevrimiçi sayısı (`user_sessions.last_seen_at`, her sayfa isteğinde) ve footer'da üye/misafir. **Test:** İkinci tarayıcı açılınca artıyor, 5 dakika sonra düşüyor; statik dosya isteği saymıyor.
- [ ] **3.4** Tema anahtarı (`theme.js`, `sb_theme`). **Test:** Tema değiştirip yenileyince korunuyor; hiçbir EJS dosyasında satır içi script veya `onclick=` yok.
- [ ] **3.5** `/sitemap.xml` ve `/site-haritasi`. **Test:** XML geçerli; yalnızca herkese açık adresler var.
- [ ] **3.6** Gün sonu: seed (14 günlük `visitor_logs` vb.), kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 4 — Duyurular ve SSS

Başlamadan önce `SECURITY.md` §7, §11 ve `DATABASE.md` baştan sona okunur.

- [ ] **4.1** `utils/slug.js` (çakışmada `-2`). **Test:** "Çalışma Şöleni" iki kez → `calisma-soleni`, `calisma-soleni-2`.
- [ ] **4.2** `upload` middleware'i (`memoryStorage`, magic bytes, rastgele ad) ve yükleme limiter'ı. **Test:** `.jpg` yapılmış `.txt` reddedilir ve diske yazılmaz; 5 MB üstü reddedilir.
- [ ] **4.3** Admin duyuru yönetimi (liste, oluştur, düzenle, sil, yayın durumu; `upload → csurf` sırası). **Test:** Admin olmayan 403; `<script>` içeren içerik düz metin görünüyor.
- [ ] **4.4** Herkese açık duyuru listesi, `/duyurular/:slug`, ana sayfada son duyurular. **Test:** Taslak görünmüyor; slug açılıyor.
- [ ] **4.5** Admin SSS yönetimi ve ana sayfada akordeon. **Test:** Pasif SSS görünmüyor.
- [ ] **4.6** Gün sonu: seed, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 5 — Galeri

- [ ] **5.1** Admin galeri yönetimi (yükleme, silme; dosya da silinir). **Test:** Sahte resim reddedilir; silinince dosya diskten gider.
- [ ] **5.2** `/galeri` ızgarası ve ana sayfada önizleme. **Test:** Boş galeride yönlendiren mesaj.
- [ ] **5.3** Tam ekran görüntüleyici (`gallery.js`): ileri-geri butonları, klavye okları, Esc. **Test:** Oklar ve butonlar çalışıyor; ilk/son görselde döngü veya durma net.
- [ ] **5.4** Gün sonu: seed (örnek görseller; dosyalar elle eklenir), kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 6 — Soru-Cevap

- [ ] **6.1** Soru oluşturma (slug), liste ve `/sorular/:slug`. **Test:** Ziyaretçi okur ama soramaz; slug'lı adres açılır.
- [ ] **6.2** Cevap yazma. **Test:** Ziyaretçi cevap yazamaz (girişe yönlenir).
- [ ] **6.3** Kendi soru/cevabını silme. **Test:** Başkasının sorusunu silmeye çalışınca reddedilir.
- [ ] **6.4** Gün sonu: seed, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 7 — Admin paneli

- [ ] **7.1** `/admin` yerleşimi ve istatistikler (sayılar, ziyaretçi sayaçları, son 14 gün). **Test:** Admin olmayan 403.
- [ ] **7.2** Kullanıcı listesi ve aktif/pasif. **Test:** Pasif yapılan kullanıcının açık oturumu düşer; admin kendini pasifleştiremez.
- [ ] **7.3** Çevrimiçi listesi. **Test:** Footer sayısıyla tutarlı.
- [ ] **7.4** Soru ve cevap moderasyonu. **Test:** Silinen içerik görünmüyor.
- [ ] **7.5** Duyuru, galeri ve SSS yönetim sayfalarının admin menüsüne bağlanması. **Test:** Hepsi menüden erişiliyor.
- [ ] **7.6** Gün sonu: seed, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# GÜN 8 — Çalışma alanı, üye ekleme, görevler, puan

> Bu gün en yoğun gündür. Gün içinde yetişmeyecek görünürse ajan **kullanıcıya bildirir** ve günü iki oturuma bölmeyi önerir. Dashboard ve takvim yalnızca her şey bittikten sonra düşünülür.

Başlamadan önce `BUSINESS_RULES.md` ve `SECURITY.md` §5 baştan sona okunur.

- [ ] **8.1** Çalışma alanı oluşturma (slug, oluşturan `kurucu`) ve listeleme. **Test:** Listede görünüyor; aynı ad `-2`.
- [ ] **8.2** `workspaceAccess` middleware'i. **Test:** Üye olmayan 404; yetkisi yetmeyen üye 403.
- [ ] **8.3** E-postayla üye ekleme ve rol değiştirme. **Test:** Olmayan e-posta anlaşılır hata; aynı kişi iki kez eklenemez; üye bu rotada 403; üye listesinde başkasının e-postası görünmüyor.
- [ ] **8.4** Görev oluşturma ve düzenleme (dropdown yalnızca alanın üyeleri; zorluk; son tarih). **Test:** Başka alandan kullanıcı atanamıyor; geçmiş tarih reddedilir.
- [ ] **8.5** Görev listesi/detayı ve "Gecikti" etiketi. **Test:** Süresi geçmiş görevde etiket; başka alanın görev id'si 404.
- [ ] **8.6** Durum ilerletme (atandı → devam → tamamlandı). **Test:** Atanan olmayan 403; body ile `status` gönderilerek durum değiştirilemez.
- [ ] **8.7** Görev silme. **Test:** Üye silemez.
- [ ] **8.8** Puan hesabı, çalışma alanı puan sıralaması ve profilde puan özeti. **Test:** "Zor" görev tamamlanınca +20; alanlar arası puan karışmıyor.
- [ ] **8.9** Gün sonu: seed, kod anlatımı, `SUNUM_NOTLARI.md`, commit mesajı önerisi.

---

# Son kontrol ve prova (kısa oturum)

- [ ] **S.1** Bütün sayfalar 360 px, 768 px ve 1280 px'te kontrol edilir. **Test:** Yatay kaydırma yok.
- [ ] **S.2** Boş liste mesajları, toast'lar, onay modal'ları, 403/404/500 sayfaları. **Test:** Her listede boş durum görünüyor.
- [ ] **S.3** XSS kontrolü: `<script>` içeren başlık, ad, duyuru ve soru alanları düz metin görünüyor.
- [ ] **S.4** Güvenlik son kontrolü: `SECURITY.md` §16 listesi bütün rotalar için işaretlenir; `npm audit` yeniden çalıştırılır (V31, V38); `git log` ve depoda `.env` yok. Yeni **high/critical** açık çıkarsa kullanıcıya bildirilir.
- [ ] **S.5** `README.md`: kurulum, `.env` açıklaması, `npm run db:sync` ve `db:seed`, demo hesapları (yalnızca geliştirme), kriter eşlemesi.
- [ ] **S.6** `db:sync` + `db:seed` temiz veritabanıyla bir kez denenir. **Test:** Bütün ekranlar dolu.
- [ ] **S.7** Sunum provası:
  1. Ana sayfa: footer sayaçları ve site haritası.
  2. Kayıt, giriş ve çıkış.
  3. Duyuru (slug'lı adres), galeri (ok ve klavye), SSS.
  4. Soru-Cevap.
  5. Çalışma alanı: slug, üye ekleme, görev, tamamlama, puan sıralaması.
  6. Token'sız form → 403 (CSRF).
  7. Yetkisiz admin → 403; üye olmayan çalışma alanı → 404.
  8. Admin paneli: istatistik, kullanıcı aktif/pasif, çevrimiçi.
  9. Mobil görünüm.
  10. Tema ve LocalStorage.
  **Test:** Senaryo baştan sona hatasız oynatılıyor.
- [ ] **S.8** `SUNUM_NOTLARI.md` son gözden geçirme ve olası hoca soruları provası.
- [ ] **S.9** (Zaman kalırsa) Dashboard ve aylık takvim.

---

## Aşama 2 ve 3 (sunumdan sonra — şimdi YAPILMAYACAK)
Bkz. `docs/PRD.md` §3 ve §4.
