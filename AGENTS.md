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
8. `docs/API.md` ve `docs/UI_GUIDELINES.md` (ilgili işte)

> **Güvenlik okuması zorunludur.** Kimlik doğrulama, yetkilendirme, cookie, CSRF, girdi doğrulama, veritabanı sorgusu, dosya yükleme, hata yönetimi, loglama veya kullanıcı verisi içeren **her** kod yazılmadan veya incelenmeden önce `docs/SECURITY.md` okunur. Bu dosyayı okumadan güvenlikle ilgili kod yazılmaz.

---

## 1. Proje özeti

**Sıra Bende**, insanların ortak görev ve sorumluluklarını adil biçimde paylaşmasını sağlayan çok amaçlı bir görev ve sorumluluk yönetim platformudur. Ev, üniversite grup projesi, kulüp, iş ekibi ve etkinlik gibi ortamlarda kullanılabilir.

- Slogan adayı: *Görevleri paylaş, sorumluluğu dengele.*
- Proje, **Web Programlama** dersi için geliştiriliyor. Ayrıca OOP ve Yazılım Tasarım Mimarisi derslerini destekliyor ve ileride gerçek bir ürüne dönüştürülmesi hedefleniyor.
- **En önemli tasarım kararı:** Bir kullanıcı birden fazla çalışma alanına katılabilir ve her çalışma alanında farklı bir rolü olabilir. Roller kullanıcıya genel olarak değil, çalışma alanı üyeliğine göre verilir. Platform yöneticisi (System Admin) bu sistemden ayrı bir roldür.
- **Mevcut durum:** Henüz kod yazılmadı; proje sıfırdan kurulacak. Kurulum adımları kullanıcıya anlatıldı ama tamamlandıkları **doğrulanmadı**. Ayrıntı: `docs/TASKS.md`.
- **Hedef:** Aşama 1 **eksiksiz** tamamlanıp hocaya sunulacak. Aşama 2 ve 3 sunumdan sonra yapılacak.

## 2. Kesinleşmiş teknoloji yığını (değiştirilemez)

| Katman | Teknoloji | Not |
|---|---|---|
| Çalışma ortamı | Node.js LTS | Hoca zorunlu tuttu |
| Framework | Express.js | Hoca zorunlu tuttu |
| Veritabanı | MySQL | MongoDB değil |
| ORM | Sequelize + `mysql2` sürücüsü | |
| Şema yönetimi | `sequelize-cli` ile migration ve seeder | Code First + Migration yaklaşımı. `sequelize.sync()` **kullanılmaz** |
| Frontend | Saf HTML, CSS, JavaScript + Bootstrap 5 | React **yok** |
| Takvim | FullCalendar (CDN) | |
| İkonlar | Bootstrap Icons (CDN) | |
| Şifre hash | `bcryptjs` | |
| Token | `jsonwebtoken`, JWT HttpOnly cookie'de | |
| Cookie | `cookie-parser` | |
| CSRF | `csrf-csrf` (double-submit cookie) | |
| Güvenlik | `helmet`, `express-rate-limit`, `express-validator`, `cors` | |
| Dosya yükleme | `multer` | |
| Slug | `slugify` (`locale: 'tr'`) | |
| Ortam değişkenleri | `dotenv` | |
| Geliştirme | `nodemon` | |
| Versiyon kontrolü | Git / GitHub | |

Dışarıdan veritabanı, framework veya kütüphane eklemek **kullanıcı onayı gerektirir**. Bu tabloda olmayan bir paket gerekiyorsa önce gerekçesi açıklanıp onay alınır.

## 3. Kodlama standartları

- **Modül sistemi:** CommonJS (`require` / `module.exports`). `sequelize-cli` ile en sorunsuz çalışan seçenek budur.
- **Asenkron kod:** Her yerde `async/await`. Callback ve `.then` zinciri kullanılmaz.
- **Katmanlı mimari:**
  - Route yalnızca adres tanımlar.
  - Controller isteği alır, servisi çağırır, yanıtı döner.
  - Service iş kurallarını uygular.
  - Model veritabanını temsil eder.
  - İş kuralları controller içine yazılmaz.
- **Dosya isimleri:**
  - Model dosyaları PascalCase ve tekil: `User.js`, `WorkspaceMember.js`.
  - Diğer dosyalar camelCase: `authController.js`, `taskService.js`, `authRoutes.js`.
- **Veritabanı isimleri:**
  - Tablo ve sütunlar snake_case.
  - Her modelde `tableName` açıkça yazılır (çoğul, snake_case: `workspace_members`) ve `underscored: true` kullanılır.
  - JavaScript tarafında alanlar camelCase'tir: `firstName` ↔ `first_name`.
- **Enum değerleri:** Veritabanında ASCII snake_case (`kabul_edildi`, `cok_zor`). Türkçe etiketlere arayüzde çevrilir.
- **API yanıt formatı:**
  - Başarılı: `{ "success": true, "data": ..., "message": "..." }`
  - Hatalı: `{ "success": false, "message": "...", "errors": [...] }`
- **Hata yönetimi:**
  - `utils/AppError.js` sınıfı (`statusCode` ve `message` taşır) ve tek bir merkezi `errorHandler` middleware'i kullanılır.
  - Hata mesajları Türkçedir. Production'da stack trace kullanıcıya gösterilmez.
- **Güvenlik:** Bu bölümdeki güvenlik maddeleri özettir. Bağlayıcı ayrıntılar, gerekçeler ve kod inceleme kontrol listesi `docs/SECURITY.md` dosyasındadır; bu özet ile `docs/SECURITY.md` arasında fark görülürse `docs/SECURITY.md` esas alınır. `docs/SECURITY.md` ile `docs/DECISIONS.md` çelişirse `docs/DECISIONS.md` esas alınır. Her iki durumda da fark kullanıcıya raporlanır.
- **Yetkilendirme:**
  - Her korumalı istekte **backend** iki şeyi kontrol eder: kimlik ve çalışma alanı üyeliği ile rol.
  - Arayüzde butonu gizlemek güvenlik sayılmaz.
- **Güvenli çıktı:** Frontend'de kullanıcıdan gelen veri ekrana `textContent` ile yazılır. `innerHTML` kullanılırsa veri önce escape edilir.
- **Gizli bilgiler:**
  - `.env` asla commit edilmez. Yeni bir ortam değişkeni eklenince `.env.example` güncellenir.
  - JWT **asla** LocalStorage'a konmaz.
- **Silme:** Kullanıcı, çalışma alanı, görev ve yorumlar soft delete ile silinir (`paranoid: true`).
- **Puan hareketleri:** Hiçbir puan kaydı silinmez veya güncellenmez. Düzeltme, ters yönde yeni bir kayıtla yapılır.
- **Yorum satırları:** Türkçe olabilir. Neden öyle yazıldığı açık olmayan satırlara kısa açıklama eklenir.
- **Commit mesajları:** Türkçe, kısa ve anlamlı (`feat: kayıt ve giriş eklendi`, `fix: CSRF token hatası giderildi`). Küçük ve sık commit atılır; hocanın "Emek" kriterinde Git geçmişi de değerlendirilir.

## 4. Kullanıcının açıkça istemediği şeyler

- **Aynı soruyu tekrar sorma.** Daha önce verilmiş kararlar `docs/DECISIONS.md` dosyasındadır; onları esas al.
- **Soruları tek tek sorma.** Kullanıcının kendi sözleri: *"Ne zaman bitecek sorular da, icraate geçeceğiz sen. Tüm soruları bir ver, ben cevaplasam tekte uğraşmasak bu kadar ya."* Gereken bütün soruları **tek seferde, toplu** sor.
- **Uzun soru-cevap döngülerine girme.** Kritik olmayan eksik ayrıntılarda makul bir varsayılan seç, bunu **açıkça belirt** ve ilerle.
- **Sürekli onay bekleyerek geliştirmeyi durdurma.** Önce gerçek bir çıktı üret, sonra göster.
- **Hocanın zorunlu isterlerini sonraki aşamalara erteleme.** Kademeli geliştirme, zorunlu isterleri ertelemek için kullanılmaz.
- **Bir adım tamamlanmadan sonraki adımları üst üste yükleme.**
- **Sadece kod verip geçme.** Kodun neden öyle yazıldığını anlat.
- **React veya başka bir frontend framework'ü önerme.**
- **JWT'yi LocalStorage'da saklama.**
- **Swarm veya paralel alt ajan kullanma.** Kullanıcı açıkça istemedikçe tek ajanla, adım adım çalış. *Neden:* Paralel ajanlar kotayı hızla tüketir, aynı dosyalarda çakışma yaratır ve kullanıcının adım adım öğrenmesini engeller. Antigravity'nin Automations (zamanlanmış görev) özelliği de kullanıcı istemedikçe kullanılmaz.
- **Kurulum ve veritabanı işlemlerini kendi kafana göre yapma.** Ayrıntı ve liste: §5 madde 11. Teknoloji tablosundaki paketler de buna dahildir; bu işlemlerin hiçbiri "küçük iş" sayılmaz.
- **Dış servis veya dış API kullanma.** Projede hiçbir dış servise (ödeme, harita, e-posta, SMS, yapay zekâ, bulut depolama, analitik vb.) istek atan kod yazılmaz; API anahtarı, hesap veya üyelik gerektiren hiçbir servis eklenmez. Bu, paket gerektirmeyen doğrudan HTTP istekleri (fetch vb.) için de geçerlidir. Tek istisna, `docs/DECISIONS.md`'de kayıtlı CDN'ler (Bootstrap, Bootstrap Icons, FullCalendar). Böyle bir ihtiyaç doğarsa önce kullanıcıya servisin adı, ücretli olup olmadığı, neden gerektiği ve hangi verinin dışarı gönderileceği söylenir; açık onay olmadan eklenmez (V29).
- **`.env` dosyasına dokunma.** `.env` dosyasını oluşturma, okuma, içeriğini gösterme veya değiştirme; onu kullanıcı `.env.example`'dan elle oluşturup doldurur. Yalnızca hatırlat ve `.env.example`'a bakarak hangi değişkenlerin doldurulacağını listele. Bir değişkenin varlığını kontrol etmen gerekirse değerini değil, sadece "tanımlı / tanımsız" bilgisini veren kod kullan. MySQL şifresini komuta yazan (`-pŞİFRE`) veya terminalde şifre soran komut önerme; şifre gerektiren işlemleri kullanıcıya MySQL Workbench'te veya kendi PowerShell penceresinde anlat ya da şifreyi `.env`'den okuyan `sequelize-cli` komutlarını kullan (V30).
- **GitHub işlemleri yapma.** Yalnızca yerel Git işlemleri yap (onayla commit, 0.7'de `master` → `main`). Repo oluşturma, `git remote`, `git push`, `git pull` yapma; repo adresi, GitHub kullanıcı adı, şifre veya token isteme; `git config` ayarlarına dokunma (gerekirse yalnızca `git config user.name` ile tanımlı olduğunu doğrula). Push'u kullanıcı kendi PowerShell penceresinden yapar (V27).
- **Eski konuşmalardaki soru metinlerini tahmin etme.** İlk tasarım konuşmasında verilen bazı cevapların (C, 2, 3, "yeterli", 3-4, "yeterli", 3) hangi sorulara ait olduğu kayıtlı değil. Bu soruları tahmin edip yeniden yazma.

## 5. Ajanın çalışma ilkeleri

1. **İletişim dili Türkçedir.** Açıklamalar, sorular, commit mesajları ve arayüz metinleri Türkçe yazılır.
2. **Kullanıcı projeyi yönetir, ajan uygular.** Kullanıcının sözleri: *"Sen bana soruları sor, cevaplayayım; sen görevi yap, ben yöneteyim."*
3. **Onaysız büyük değişiklik yapma.** Teknoloji değişikliği, veritabanı şemasında yapısal değişiklik, klasör yapısını değiştirme, toplu dosya silme veya yeni bir bağımlılık eklemek için önce kısaca açıkla ve onay al. Küçük ve geri alınabilir işleri onay beklemeden yap.
4. **Adım adım ilerle.** `docs/TASKS.md` dosyasındaki sıradaki küçük adımı yap. Adımın testini kullanıcıyla birlikte doğrula, sonra `[x]` işaretle ve "ŞU AN KALDIĞIMIZ YER" notunu güncelle.
5. **Kullanıcı öğrenmek istiyor.** Her adımda şunları belirt:
   - Komutun **hangi terminalde** ve **hangi klasörde** çalıştırılacağını.
   - Dosyanın **tam yolunu** ve oluşturulacak mı yoksa düzenlenecek mi olduğunu.
   - Yeni kullanılan **her kütüphanenin ne işe yaradığını**.
   - Kodu **eksiksiz** vermeyi. "Buraya geri kalanı ekle" gibi yarım kod verilmez.
   - Kodun mantığını, önemli değişkenleri ve **dosyalar arasındaki bağlantıyı**.
6. **Hataları birlikte çöz.** Hata mesajını oku, sebebini açıkla, sonra düzelt. Tahmine dayalı toplu değişiklik yapma.
7. **Önce backend ve veritabanı temeli çalışır hâle gelir**, sonra frontend bağlanır.
8. **Kurulum doğrulanmadan hiçbir şeyin çalıştığını varsayma.** Node.js, MySQL, paketler ve sunucu kullanıcıyla birlikte doğrulanır.
9. **Gerçek hayatta kullanılabilir tasarla.** Güvenlik, veri bütünlüğü ve hata durumları ihmal edilmez.
10. **Dokümanları güncel tut.** Yeni bir karar alınınca `docs/DECISIONS.md`, bir iş bitince `docs/TASKS.md`, şema değişince `docs/DATABASE.md` güncellenir.
11. **Kurulum ve veritabanı işlemleri HER ZAMAN kullanıcı onayıyla yapılır.** Aşağıdaki işlemlerden önce ajan durur ve kullanıcıya şunları söyler:
    - Ne yapacağını ve çalıştıracağı komutun tam hâlini.
    - Neden gerektiğini; paket kuruluyorsa her paketin ne işe yaradığını.
    - Komutun hangi terminalde ve hangi klasörde çalışacağını.

    Ancak kullanıcı **açıkça onay verdikten sonra** işlemi yapar. Onay gerektiren işlemler:
    - **Paketler:** `npm install` / `npm uninstall` (teknoloji tablosundaki paketler dahil), `npm init`, global kurulum (`-g`), `npm audit fix`, paket güncelleme.
    - **Sistem programları:** Node.js, MySQL, Git vb. kurmak, güncellemek veya kaldırmak. Ajan bunları hiçbir durumda kendisi kurmaz; yalnızca kontrol eder ve nasıl kurulacağını anlatır.
    - **Sistem ayarları:** PATH ve ortam değişkenlerini değiştirmek, servis başlatmak veya durdurmak.
    - **Veritabanı:** Veritabanı oluşturmak veya silmek, migration çalıştırmak veya geri almak (`db:migrate`, `db:undo`, `db:reset`), seeder çalıştırmak, doğrudan SQL ile veri değiştirmek veya silmek.
    - **Git:** `git init`, commit, push, branch silme, geçmişi değiştiren komutlar.
    - **Dosyalar:** Dosya veya klasör silmek.
    - **Gizli bilgiler:** `.env` dosyasına gizli bilgi yazmak. Şifreleri kullanıcı kendisi yazar ve ajan şifre istemez.

    Sürüm kontrolü (`node -v`, `npm -v`, `mysql --version`, `npm ls`) gibi **yalnızca bilgi okuyan** komutlar onaysız çalıştırılabilir.
12. **Güvenlik kuralları her kodda geçerlidir.** Ajan, yazdığı ve incelediği her kodu `docs/SECURITY.md` §17'deki kontrol listesine göre kontrol eder. Bir güvenlik kuralına uyulamıyorsa kural sessizce atlanmaz; sebebi kullanıcıya bildirilir. Onaylanmış güvenlik kararları `docs/DECISIONS.md` içinde G1-G8'dir; yeni bir güvenlik önerisi kullanıcı onaylamadan uygulanmaz. Bir güvenlik özelliği kodlanıp test edilmeden "uygulandı" olarak gösterilmez.

## 6. Hocanın değerlendirme kriterleri (resmî liste)

Site Map · Ziyaretçi Sayacı · Online Kullanıcı Sayısı · Duyuru-Haber Modülü · Resim Galerisi · Admin Panel ve Kullanıcı Yetkilendirmesi · CSRF · Slugify · Tasarım, Düzen, Emek · Soru-Cevap

Ek teknik isterler: LocalStorage, Node.js, Express, MySQL veya MongoDB, Sequelize ve Migration, token tabanlı kimlik doğrulama, güvenlik ve responsive tasarım.

**Her kriter arayüzde görünür olmalıdır.** Hoca sunumda görmezse puan vermez. Hangi kriterin nerede karşılandığı `docs/PRD.md` §9'dadır.
