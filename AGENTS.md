# AGENTS.md — Sıra Bende

Bu dosya, projede çalışan yapay zekâ ajanının uyacağı kuralları tanımlar. Her oturumun başında okunmalıdır.
Proje hafızası `docs/` klasöründedir. Ajan çalışmaya başlamadan önce sırayla şunları okumalıdır:

1. `docs/TASKS.md`: en üstteki "ŞU AN KALDIĞIMIZ YER" bölümü
2. `docs/PRD.md`
3. `docs/ARCHITECTURE.md`
4. `docs/DATABASE.md`
5. `docs/BUSINESS_RULES.md`
6. `docs/DECISIONS.md`
7. `docs/SECURITY.md`
8. `docs/API.md`, `docs/UI_GUIDELINES.md` ve `docs/SUNUM_NOTLARI.md` (ilgili işte ve gün sonlarında)

> **Güvenlik okuması zorunludur.** Kimlik doğrulama, oturum, yetkilendirme, cookie, CSRF, girdi doğrulama, veritabanı sorgusu, dosya yükleme, hata yönetimi, loglama veya kullanıcı verisi içeren **her** kod yazılmadan veya incelenmeden önce `docs/SECURITY.md` baştan sona okunur ve okunduğu belirtilir. Bu dosyayı okumadan güvenlikle ilgili kod yazılmaz.

---

## 1. Proje özeti

**Sıra Bende**, insanların ortak görev ve sorumluluklarını adil biçimde paylaşmasını sağlayan çok amaçlı bir görev ve sorumluluk yönetim platformudur. Ev, üniversite grup projesi, kulüp, iş ekibi ve etkinlik gibi ortamlarda kullanılabilir.

- Slogan adayı: *Görevleri paylaş, sorumluluğu dengele.*
- Proje, **Web Programlama** dersi için geliştiriliyor. Ayrıca OOP ve Yazılım Tasarım Mimarisi derslerini destekliyor ve ileride gerçek bir ürüne dönüştürülmesi hedefleniyor.
- **En önemli tasarım kararı:** Bir kullanıcı birden fazla çalışma alanına katılabilir ve her çalışma alanında farklı bir rolü olabilir (`kurucu`, `yonetici`, `uye`). Roller kullanıcıya genel olarak değil, çalışma alanı üyeliğine göre verilir. Platform seviyesinde ise 3 rol vardır: ziyaretçi (girişsiz), kullanıcı (`user`) ve sistem yöneticisi (`admin`).
- **Takvim ve süre:** Toplam 2,5 hafta, haftada 3 gün, günde ~3 saat (8 çalışma günü). Sunum **28 Aralık haftasında** (V34).
- **Mevcut durum ve kapsam:** Faz 0 (kurulum, paketler, minimal `server/app.js`, ilk commit) tamamlandı. 5 Aralık 2026 kararlarıyla (V34-V49) proje EJS + `express-session` + `csurf` + `sync({ alter: true })` tabanlı MVC yapısına geçirildi. Aşama 1 kapsamı `docs/PRD.md` ve `docs/TASKS.md` içindedir; geri kalan özellikler sunum sonrasına (Aşama 2 ve 3) bırakıldı.

## 2. Kesinleşmiş teknoloji yığını (değiştirilemez)

| Katman | Teknoloji | Not |
|---|---|---|
| Çalışma ortamı | Node.js LTS | Hoca zorunlu tuttu |
| Framework | Express.js (5.x) | Hoca zorunlu tuttu |
| Veritabanı | MySQL | MongoDB değil |
| ORM | Sequelize + `mysql2` sürücüsü | |
| Şema yönetimi ve demo veri | `sequelize.sync({ alter: true })` + `bulkCreate` | Migration ve `sequelize-cli` **yok**. `sync` sunucu açılışında çalışmaz; `npm run db:sync` ve `npm run db:seed` ile elle çalıştırılır (V37) |
| Görünüm (View) ve arayüz | EJS (partial, `include`, `res.locals`) + Saf CSS, Vanilla JS + Bootstrap 5 (CDN) | React **yok**; ayrı JSON API **yok** (V36) |
| İkonlar (ve kalırsa takvim) | Bootstrap Icons (CDN); zaman kalırsa FullCalendar (CDN) | |
| Oturum yönetimi | `express-session` | Session'da yalnızca `userId`, `role`, `name` tutulur; HttpOnly cookie (V36) |
| CSRF | `csurf` | Önce `express-session`, sonra `csurf`; formlarda gizli `_csrf` alanı. Bakımı bırakıldığı bilinen risk olarak kayıtlıdır (V38) |
| Şifre hash | `bcryptjs` | `async/await` ile kullanılır |
| Cookie | `cookie-parser` | `visitor_id` takibi için |
| Güvenlik | `helmet`, `express-rate-limit`, `express-validator` | `cors` paketinin akıbeti Gün 1'de kullanıcı onayıyla belirlenir |
| Dosya yükleme | `multer` | `memoryStorage` + magic bytes kontrolü (G6, V48) |
| Slug | `slugify` (`locale: 'tr'`) | |
| Ortam değişkenleri | `dotenv` | |
| Geliştirme | `nodemon` | |
| Versiyon kontrolü | Git / GitHub | Tüm Git işlemlerini kullanıcı yapar (V33) |

Dışarıdan veritabanı, framework veya kütüphane eklemek **kullanıcı onayı gerektirir**. Bu tabloda olmayan bir paket gerekiyorsa önce gerekçesi açıklanıp onay alınır.

## 3. Kodlama standartları

- **Modül sistemi:** CommonJS (`require` / `module.exports`).
- **Asenkron kod:** Her yerde `async/await`. Callback ve `.then` zinciri kullanılmaz.
- **MVC mimarisi (`server/`):**
  - `routes`: Yalnızca adres, middleware zinciri ve controller eşlemesini tanımlar; iş kuralı içermez.
  - `controllers`: İsteği alır, iş kurallarını ve model işlemlerini yürütür, `res.render` ile sayfa döner veya `res.redirect` ile yönlendirir (POST → Redirect → GET).
  - `models`: Sequelize modellerini, model içi `validate` kurallarını ve `association` ilişkilerini tanımlar.
  - `views`: EJS şablonları (`partials/`, sayfalar, `admin/`, `errors/`). Statik dosyalar (`css`, `js`, `img`) proje kökündeki `public/` klasöründedir.
- **Dosya isimleri:**
  - Model dosyaları PascalCase ve tekil: `User.js`, `WorkspaceMember.js`.
  - Diğer JS dosyaları camelCase: `authController.js`, `authRoutes.js`.
- **Veritabanı isimleri:**
  - Tablo ve sütunlar snake_case; `AUTO_INCREMENT` `id` ve `timestamps: true` kullanılır.
  - Her modelde `tableName` açıkça yazılır (çoğul, snake_case: `workspace_members`) ve `underscored: true` kullanılır.
  - JavaScript tarafında alanlar camelCase'tir: `firstName` ↔ `first_name`.
- **Enum değerleri:** Veritabanında ASCII snake_case (`devam_ediyor`, `cok_zor`). Türkçe etiketlere arayüzde çevrilir.
- **Geri bildirim ve yönlendirme:** İşlem sonrası mesajlar session'da geçici (flash) olarak tutulur ve bir sonraki sayfada Bootstrap toast olarak gösterilir. Boş listelerde kullanıcıyı yönlendiren mesajlar bulunur (V46).
- **Hata yönetimi:**
  - `utils/AppError.js` sınıfı (`statusCode` ve `message` taşır) ve tek bir merkezi `errorHandler` middleware'i kullanılır.
  - Hata mesajları Türkçedir. Hata sayfalarında (403, 404, 500) ve production ortamında stack trace veya sunucu ayrıntısı gösterilmez.
- **Güvenlik:** Bu bölümdeki güvenlik maddeleri özettir. Bağlayıcı ayrıntılar ve kod inceleme kontrol listesi `docs/SECURITY.md` dosyasındadır; fark görülürse `docs/SECURITY.md`, onunla `docs/DECISIONS.md` çelişirse `docs/DECISIONS.md` esas alınır ve fark kullanıcıya raporlanır.
- **Yetkilendirme:**
  - Her korumalı istekte **sunucu** kimliği, hesabın aktifliğini (`is_active`) ve gerekiyorsa çalışma alanı üyeliği ile rolü kontrol eder (`isAuth`, `isAdmin`, `workspaceAccess`).
  - Giriş yapmamış kullanıcı korumalı adrese gelirse `/giris?url=<adres>` sayfasına yönlendirilir; girişten sonra yalnızca `/` ile başlayan (ve `//` ile başlamayan) adreslere dönülür (V40).
  - Arayüzde butonu gizlemek güvenlik sayılmaz.
- **Güvenli çıktı:** EJS şablonlarında kullanıcı verisi **yalnızca `<%= %>`** ile (otomatik escape edilerek) yazılır. Tarayıcı JS'inde `textContent` kullanılır. Satır içi `<script>` ve `onclick=` kullanılmaz.
- **Gizli bilgiler:**
  - `.env` asla commit edilmez. Yeni bir ortam değişkeni eklenince `.env.example` güncellenir.
  - Oturum bilgisi, token veya kişisel veri **asla** LocalStorage'a konmaz (yalnızca `sb_theme` gibi tercih anahtarları saklanır).
- **Silme ve puanlama:** Soft delete (`paranoid`) kullanılmaz (V44); kullanıcı silinmez, admin tarafından pasifleştirilir; ilişkilerde `docs/DATABASE.md` içindeki `ON DELETE` ve `ON UPDATE CASCADE` kuralları uygulanır (V41). Puan ayrı tabloda saklanmaz; tamamlanan görevlerin zorluğundan hesaplanır (V43).
- **Yorum satırları:** Türkçe olabilir. Neden öyle yazıldığı açık olmayan satırlara kısa açıklama eklenir.
- **Commit mesajları:** Türkçe, kısa ve anlamlı (`feat: kayıt ve giriş eklendi`, `docs: yeni mimariye göre dokümanlar güncellendi`). Her test edilmiş adım sonunda ajan mesaj önerir, commit'i kullanıcı atar (V33).

## 4. Kullanıcının açıkça istemediği şeyler

- **Aynı soruyu tekrar sorma.** Daha önce verilmiş kararlar `docs/DECISIONS.md` dosyasındadır; onları esas al.
- **Soruları tek tek sorma.** Kullanıcının kendi sözleri: *"Ne zaman bitecek sorular da, icraate geçeceğiz sen. Tüm soruları bir ver, ben cevaplasam tekte uğraşmasak bu kadar ya."* Gereken bütün soruları **tek seferde, toplu** sor.
- **Uzun soru-cevap döngülerine girme.** Kritik olmayan eksik ayrıntılarda makul bir varsayılan seç, bunu **açıkça belirt** ve ilerle.
- **Sürekli onay bekleyerek geliştirmeyi durdurma.** Önce gerçek bir çıktı üret, sonra göster (onay gerektiren kurulum/veritabanı/silme işlemleri hariç).
- **Hocanın zorunlu isterlerini sonraki aşamalara erteleme.** Kademeli geliştirme, zorunlu isterleri ertelemek için kullanılmaz.
- **Bir adım tamamlanmadan sonraki adımları üst üste yükleme.**
- **Sadece kod verip geçme.** Kodun neden öyle yazıldığını anlat.
- **React veya başka bir frontend framework'ü önerme.**
- **Oturum bilgisini, token'ı veya kişisel veriyi LocalStorage'da saklama.**
- **Swarm veya paralel alt ajan kullanma.** Kullanıcı açıkça istemedikçe tek ajanla, adım adım çalış. *Neden:* Paralel ajanlar kotayı hızla tüketir, aynı dosyalarda çakışma yaratır ve kullanıcının adım adım öğrenmesini engeller. Antigravity'nin Automations (zamanlanmış görev) özelliği de kullanıcı istemedikçe kullanılmaz.
- **Kurulum, veritabanı ve silme işlemlerini kendi kafana göre yapma.** Ayrıntı ve liste: §5 madde 11. Teknoloji tablosundaki paketler de buna dahildir; bu işlemlerin hiçbiri "küçük iş" sayılmaz.
- **Dış servis veya dış API kullanma.** Projede hiçbir dış servise (ödeme, harita, e-posta, SMS, yapay zekâ, bulut depolama, analitik vb.) istek atan kod yazılmaz; API anahtarı, hesap veya üyelik gerektiren hiçbir servis eklenmez. Bu, paket gerektirmeyen doğrudan HTTP istekleri (fetch vb.) için de geçerlidir. Tek istisna, `docs/DECISIONS.md`'de kayıtlı CDN'ler (Bootstrap, Bootstrap Icons, FullCalendar). Böyle bir ihtiyaç doğarsa önce kullanıcıya servisin adı, ücretli olup olmadığı, neden gerektiği ve hangi verinin dışarı gönderileceği söylenir; açık onay olmadan eklenmez (V29).
- **`.env` dosyasına dokunma.** `.env` dosyasını oluşturma, okuma, açma, listeleme, içeriğini gösterme veya değiştirme; onu kullanıcı `.env.example`'dan elle oluşturup doldurur. Yalnızca hatırlat ve `.env.example`'a bakarak hangi değişkenlerin doldurulacağını listele. Bir değişkenin varlığını kontrol etmen gerekirse değerini değil, sadece "tanımlı / tanımsız" bilgisini veren kod kullan. MySQL şifresini komuta yazan (`-pŞİFRE`) veya terminalde şifre soran komut önerme; şifre gerektiren işlemleri kullanıcıya MySQL Workbench'te veya kendi PowerShell penceresinde anlat ya da şifreyi `.env`'den okuyan proje script'lerini (`npm run db:sync`, `npm run db:seed`) kullanıcı onayıyla kullan (V30).
- **Git ve GitHub işlemleri yapma.** Bütün Git işlemlerini (`git add`, `git commit`, `git push`, `git pull`, `git branch`, `git remote`, repo oluşturma) kullanıcı kendi PowerShell penceresinden yapar. `.git` klasörüne yazan hiçbir komut çalıştırma; repo adresi, GitHub kullanıcı adı, şifre veya token isteme; `git config` ayarlarına dokunma. Her test edilmiş adımın sonunda kullanıcıya yalnızca **önerdiğin commit mesajını** yaz (V27, V33).
- **Eski konuşmalardaki soru metinlerini tahmin etme.** İlk tasarım konuşmasında verilen bazı cevapların (C, 2, 3, "yeterli", 3-4, "yeterli", 3) hangi sorulara ait olduğu kayıtlı değil. Bu soruları tahmin edip yeniden yazma.

## 5. Ajanın çalışma ilkeleri

1. **İletişim dili Türkçedir.** Açıklamalar, sorular, commit mesajları ve arayüz metinleri Türkçe yazılır.
2. **Kullanıcı projeyi yönetir, ajan uygular.** Kullanıcının sözleri: *"Sen bana soruları sor, cevaplayayım; sen görevi yap, ben yöneteyim."*
3. **Onaysız büyük değişiklik yapma.** Teknoloji değişikliği, veritabanı şemasında yapısal değişiklik, klasör yapısını değiştirme, toplu dosya silme veya yeni bir bağımlılık eklemek için önce kısaca açıkla ve onay al. Küçük ve geri alınabilir işleri onay beklemeden yap.
4. **Adım adım ilerle.** `docs/TASKS.md` dosyasındaki sıradaki küçük adımı yap. Adımın testini kullanıcıyla birlikte doğrula, sonra `[x]` işaretle, "ŞU AN KALDIĞIMIZ YER" notunu güncelle ve commit mesajı öner. Bir günün işi erken biterse ancak kullanıcı onayıyla sonraki günün işine geç (V47).
5. **Kullanıcı öğrenmek istiyor ve sunuma hazırlanıyor.** Her adımda şunları belirt:
   - Komutun **hangi terminalde** ve **hangi klasörde** çalıştırılacağını.
   - Dosyanın **tam yolunu** ve oluşturulacak mı yoksa düzenlenecek mi olduğunu.
   - Yeni kullanılan **her kütüphanenin ne işe yaradığını**.
   - Kodu **eksiksiz** vermeyi. "Buraya geri kalanı ekle" gibi yarım kod verilmez.
   - Kodun mantığını, önemli değişkenleri ve **dosyalar arasındaki bağlantıyı**.
   - **Her günün sonunda (V47):** (a) o günün özelliği için örnek veriyi `server/scripts/seed.js`'e ekle, (b) o gün yazılan kodu dosya dosya, basit Türkçeyle anlat, (c) `docs/SUNUM_NOTLARI.md` dosyasına "olası hoca soruları ve cevapları" ekle.
6. **Hataları birlikte çöz.** Hata mesajını oku, sebebini açıkla, sonra düzelt. Tahmine dayalı toplu değişiklik yapma.
7. **Önce veritabanı ve sunucu temeli çalışır hâle gelir**, sonra sayfalar bağlanır.
8. **Kurulum doğrulanmadan hiçbir şeyin çalıştığını varsayma.** Node.js, MySQL, paketler ve sunucu kullanıcıyla birlikte doğrulanır.
9. **Gerçek hayatta kullanılabilir tasarla.** Güvenlik, veri bütünlüğü ve hata durumları ihmal edilmez.
10. **Dokümanları güncel tut.** Yeni bir karar alınınca `docs/DECISIONS.md`, bir iş bitince `docs/TASKS.md`, şema değişince `docs/DATABASE.md`, gün bitince `docs/SUNUM_NOTLARI.md` güncellenir.
11. **Kurulum, veritabanı ve silme işlemleri HER ZAMAN kullanıcı onayıyla yapılır.** Aşağıdaki işlemlerden önce ajan durur ve kullanıcıya şunları söyler:
    - Ne yapacağını ve çalıştıracağı komutun tam hâlini.
    - Neden gerektiğini; paket kuruluyorsa/kaldırılıyorsa her paketin ne işe yaradığını.
    - Komutun hangi terminalde ve hangi klasörde çalışacağını.

    Ancak kullanıcı **açıkça onay verdikten sonra** işlemi yapar. Onay gerektiren işlemler:
    - **Paketler:** `npm install` / `npm uninstall` (teknoloji tablosundaki paketler dahil), `npm init`, global kurulum (`-g`), `npm audit fix`, paket güncelleme.
    - **Sistem programları:** Node.js, MySQL, Git vb. kurmak, güncellemek veya kaldırmak. Ajan bunları hiçbir durumda kendisi kurmaz; yalnızca kontrol eder ve nasıl kurulacağını anlatır.
    - **Sistem ayarları:** PATH ve ortam değişkenlerini değiştirmek, servis başlatmak veya durdurmak.
    - **Veritabanı:** Veritabanı oluşturmak veya silmek, şema eşitlemek (`npm run db:sync` / `sync({ alter: true })`), seed çalıştırmak (`npm run db:seed`), doğrudan SQL ile veri değiştirmek veya silmek.
    - **Dosyalar:** Dosya veya klasör silmek.
    - **Gizli bilgiler:** `.env` dosyasına dokunulmaz; gizli bilgileri yalnızca kullanıcı kendi `.env` dosyasına yazar ve ajan şifre istemez (V30).
    - **Git (özel kural — V33):** Ajan `git add`, `commit`, `push`, `branch` gibi yazma komutlarını onay alarak dahi **kendisi çalıştırmaz**; hepsini kullanıcı kendi PowerShell penceresinden yapar. Ajan yalnızca commit mesajı önerir.

    Sürüm veya paket kontrolü (`node -v`, `npm -v`, `mysql --version`, `npm ls`) gibi **yalnızca bilgi okuyan** komutlar (`.env` hariç!) onaysız çalıştırılabilir.
12. **Güvenlik kuralları her kodda geçerlidir.** Ajan, yazdığı ve incelediği her kodu `docs/SECURITY.md` §16'daki kontrol listesine göre kontrol eder. Bir güvenlik kuralına uyulamıyorsa kural sessizce atlanmaz; sebebi kullanıcıya bildirilir. Onaylanmış güvenlik kararları `docs/DECISIONS.md` içinde G1-G8 ve V34-V49'dur; yeni bir güvenlik önerisi kullanıcı onaylamadan uygulanmaz. Bir güvenlik özelliği kodlanıp test edilmeden "uygulandı" olarak gösterilmez.

## 6. Hocanın değerlendirme kriterleri (resmî 10 madde)

Site Map · Ziyaretçi Sayacı · Online Kullanıcı Sayısı · Duyuru-Haber Modülü · Resim Galerisi · Admin Panel ve Kullanıcı Yetkilendirmesi · CSRF · Slugify · Tasarım, Düzen, Emek · Soru-Cevap

- Resmî kriter listesi bu 10 maddedir (eski notlardaki migration vb. maddeler resmî kriter değildir; derste gösterildiği gibi `sync({ alter: true })` kullanılır ve token beklentisi `csurf` ile üretilen CSRF token'ı üzerinden karşılanır — V37, V39).
- **Her kriter arayüzde görünür olmalıdır.** Hoca sunumda görmezse puan vermez. Hangi kriterin nerede karşılandığı `docs/PRD.md` §9'dadır.
