# DECISIONS — Karar Kaydı

Kararların durumları:
- **KESİN:** Kullanıcı açıkça karar verdi.
- **VARSAYILAN:** Ajan önerdi, kullanıcı itiraz etmedi; geçerli kabul edilir ama kullanıcı değiştirebilir. Ajan bunları tekrar sormaz.

## Ürün kararları (KESİN)

| # | Karar |
|---|---|
| K1 | Kullanıcı birden fazla çalışma alanına katılabilir; her alanda farklı rolü olabilir. Roller üyeliğe bağlıdır. |
| K2 | Platform yöneticisi, çalışma alanı rollerinden ayrı bir roldür. |
| K3 | Kademeli geliştirme yapılacak, ama hocanın bütün zorunlu isterleri Aşama 1'de eksiksiz karşılanacak. Aşama 2 ve 3 sunumdan sonra yapılacak. |
| K4 | Takvim Aşama 1'de bulunacak. |
| K5 | Görev filtreleri: durum, kişi, tarih, öncelik, zorluk. Filtreleme frontend JavaScript'iyle yapılacak. |
| K6 | Kabul edilip tamamlanmayan göreve ceza uygulanacak (Kolay -5, Orta -10, Zor -20, Çok Zor -30). Mazeret bildirilebilecek; kabul edilirse ceza ters kayıtla geri alınacak. Aynı gecikmeye birden fazla ceza uygulanmayacak. |
| K7 | Tamamlama puanları: +5 / +10 / +20 / +30. Puanlar çalışma alanına özel; alanlar arasında ortak sıralama yok. |
| K8 | Çalışma alanına katılım: davet bağlantısı, davet kodu ve yönetici onaylı katılım talebi (üçü birlikte). |
| K9 | Kullanıcı çalışma alanından ayrılabilir; kurucu sahipliği devretmeden ayrılamaz. |
| K10 | Aşama 1'de yalnızca uygulama içi bildirim olacak. |
| K11 | Ayrı yardım merkezi olmayacak; ana sayfada SSS bulunacak. |
| K12 | Ziyaretçiler hibrit bir ana sayfa görecek: tanıtım, özellikler, nasıl çalışır, platform duyuruları, genel galeri, SSS. |
| K13 | Çalışma alanı türleri: Ev, Üniversite Projesi, Ekip, Etkinlik, Diğer. Zorunlu alanlar ad ve tür; açıklama ve kapak isteğe bağlı. |
| K14 | Çalışma alanı rolleri: Kurucu, Yönetici, Yardımcı Yönetici, Üye. |
| K15 | Görev durumları: Atandı, Kabul Edildi, Devam Ediyor, Tamamlandı, Gecikti, İptal Edildi. |
| K16 | Görevler iki yolla dağıtılacak: doğrudan atama ve görev havuzu. |
| K17 | Dashboard: özet kartları (yalnızca kullanıcının kendi görevleri), çalışma alanlarım, yaklaşan görevler, son etkinlikler, hızlı işlemler. |

## Teknik kararlar (KESİN)

| # | Karar |
|---|---|
| T1 | Backend Node.js + Express (hoca zorunlu tuttu). |
| T2 | Veritabanı MySQL; ORM Sequelize; Code First + Migration. |
| T3 | Frontend HTML, CSS, JavaScript ve Bootstrap 5. React yok. |
| T4 | Şifreler bcryptjs ile hash'lenecek, JWT kullanılacak. Token HttpOnly cookie'de saklanacak, bu yüzden CSRF koruması zorunlu. JWT LocalStorage'da saklanmayacak. |
| T5 | LocalStorage yalnızca hassas olmayan tercihler için kullanılacak. |
| T6 | Helmet, rate limit ve express-validator kullanılacak; bütün yetkilendirme backend'de yapılacak. |
| T7 | Dosya yüklemede Multer, slug üretiminde slugify kullanılacak. |

## Güvenlik kararları (KESİN — kullanıcı 20 Kasım 2026'da onayladı)

Ayrıntı ve gerekçeler: `docs/SECURITY.md`.

| # | Karar | Gerekçe |
|---|---|---|
| G1 | Parola 8-64 karakter; en az bir harf ve bir rakam. | Zayıf parolaları engeller. bcrypt yalnızca ilk 72 byte'ı kullanır; Türkçe karakterler 2 byte tuttuğu için 64 karakter güvenli sınırdır. |
| G2 | Loglama Aşama 1'de `console` ile yapılır; parola, token, cookie ve hassas body loglanmaz. Dosya logu ve izleme Aşama 3'te. | Yeni paket gerektirmez. |
| G3 | Ek rate limit'ler: davet kodu ile katılma ve katılım talebi 15 dakikada 20; heartbeat dakikada 5; dosya yükleme dakikada 10. | Davet kodu tahmini ve tablo şişmesine karşı. |
| G4 | Duyuru, soru ve cevap içerikleri düz metindir; HTML/zengin metin desteği yoktur. | HTML'yi güvenle temizlemek ek paket gerektirir; XSS riski kapanır. |
| G5 | `csrf-csrf` oturum kimliği olarak `visitor_id` cookie'si kullanılır (kurulu sürüm destekliyorsa; `ARCHITECTURE.md` R1). | Giriş yapmamış ziyaretçinin kayıt ve giriş formları da CSRF korumalı olur. |
| G6 | Multer `memoryStorage` kullanılır: önce boyut, tür ve magic bytes doğrulanır, sonra rastgele adla diske yazılır. | İçerik kontrolü ek paketsiz yapılır; geçersiz dosya diske hiç yazılmaz. |
| G7 | Üyeler birbirinin e-postasını görmez; yalnızca ad, soyad ve fotoğraf görünür. E-posta yalnızca sahibine ve admin'e görünür. | Kişisel veri en aza indirilir. |
| G8 | Karma yanıt modeli: çalışma alanının üyesi olmayana **404** (kayıt yokmuş gibi, aynı mesajla); yetkisi yetmeyen üyeye **403**; admin olmayanın admin uçlarına erişimine **403**; CSRF hatasına **403**; giriş yapmamışa **401**. | Dışarıdakine çalışma alanlarının ve kayıtların varlığı sızmaz (slug ve sıralı id taraması engellenir). 403 yalnızca bilgi sızdırmayan yerlerde kullanılır; sunumda yetkilendirme yine gösterilebilir. |

## Varsayılan kararlar (ajan önerdi, kullanıcı itiraz etmedi)

| # | Karar | Gerekçe |
|---|---|---|
| V1 | Site Map için hem dinamik `/sitemap.xml` hem `/site-haritasi` HTML sayfası yapılacak. | Arama motorları ve kullanıcılar için ikisi de gerekiyor; hoca hangisini kastettiyse karşılanmış olur. |
| V2 | Ziyaretçi sayacı: cookie'deki `visitor_id` ile aynı ziyaretçi günde 1 kez sayılacak. | Sayfa yenilemek sayıyı şişirmesin. |
| V3 | Çevrimiçi kullanıcı: 60 saniyede bir heartbeat; son 5 dakikada aktif olanlar sayılacak. Üye ve misafir ayrı gösterilecek. | |
| V4 | Slug çakışırsa `-2`, `-3` eklenecek. Türkçe karakterler dönüştürülecek (`locale: 'tr'`). Başlık değişse de slug sabit kalacak. | Paylaşılan linkler kırılmasın. |
| V5 | Sahiplik `workspaces.owner_id` alanında tutulacak; `workspace_members` tablosunda "kurucu" rolü olmayacak. | Sahipliğin tek bir doğru kaynağı olsun. |
| V6 | Yardımcı yönetici yetkileri `permissions` JSON alanında tutulacak (`manage_tasks`, `manage_members`, `manage_content`, `review_excuses`). | Ayrı yetki tablosu Aşama 1 için fazla. |
| V7 | Soft delete (`paranoid`) kullanılacak: users, workspaces, tasks, task_comments. Arşivleme `archived_at` ile yapılacak. | Veri kaybını önlemek. |
| V8 | Doğrudan atanan görev gerekçeli olarak reddedilebilir. Ne kabul ne ret yapılırsa görev kabul edilmiş sayılır ve ceza uygulanır. | Kullanıcı kabul etmeyerek cezadan kaçamasın. |
| V9 | Gecikip cezası kesilen görev sonradan tamamlanırsa normal puan verilir; ceza kalır, görev "geç tamamlandı" olarak işaretlenir. | Geç de olsa tamamlamayı teşvik etmek. |
| V10 | Gecikme ve "teslim yaklaşıyor" kontrolü 5 dakikada bir `setInterval` ile yapılacak. Ek paket yok. | |
| V11 | Havuzda kalan görev kimse almadan gecikirse `gecikti` olur, ceza kesilmez. | |
| V12 | Mazeretleri kurucu ve yönetici inceler; yardımcı yönetici yalnızca `review_excuses` yetkisi varsa inceler. | |
| V13 | Takvim FullCalendar (CDN) ile yapılacak. | Sıfırdan takvim yazmak zaman alır ve hata riski yüksek. |
| V14 | Bildirim sayısı 30 saniyede bir kontrol edilecek. Gerçek zamanlı iletişim Aşama 2'de. | |
| V15 | Şifre sıfırlama Aşama 3'te (e-posta gerektiriyor). Aşama 1'de şifre, mevcut şifre ile değiştirilecek. | |
| V16 | Zamanında tamamlama bonusu Aşama 1'de yok. | |
| V17 | CommonJS modül sistemi kullanılacak. | sequelize-cli ile uyumlu. |
| V18 | Tablolarda snake_case ve açık `tableName`, modellerde `underscored: true`. | ER diyagramıyla uyum. |
| V19 | Frontend ve backend aynı Express sunucusundan sunulacak; dosyalar `uploads/public` ve `uploads/private` olarak ayrılacak. | Cookie ve CSRF basit kalır, özel dosyalar korunur. |
| V20 | Sahiplik devrinde eski sahip `yonetici` olarak kalır. Yönetici atama ve düşürme yetkisi yalnızca kurucuda. | |
| V21 | Admin, çalışma alanlarını yalnızca moderasyon amacıyla görebilir ve içerik silebilir; görev ve puan işlemi yapamaz. | |
| V22 | Aktif bir çalışma alanının sahibi, sahipliği devretmeden veya alanı silmeden hesabını silemez. | |
| V23 | Saat dilimi Europe/Istanbul; Sequelize'da `timezone: '+03:00'`. | |
| V24 | Bootstrap, Bootstrap Icons ve FullCalendar CDN üzerinden yüklenmeye devam eder; dosyalar projeye kopyalanmaz. Sunumda internet, telefonun mobil veri paylaşımıyla sağlanır ve bu bağlantıyla prova yapılır (`TASKS.md` 12.5). | Kullanıcı kararı (20 Kasım 2026). |
| V25 | Sunum Ocak 2027 başında. Yol haritası 6 haftaya bölündü; önce altyapı, sonra hoca kriterleri, sonra görev sistemi, en son cilalama. Son haftada yeni özellik eklenmez. | Zaman yetmezse puan getiren kriterler eksik kalmasın. |
| V26 | Antigravity'de Swarm (paralel ajanlar) ve Automations kullanılmaz; tek ajanla çalışılır. Google Drive eklentisi kurulmaz. Kredi aşımı (AI Credit Overages) kapalı tutulur. | Kota ve ücret kontrolü; adım adım öğrenme. |
| V27 | GitHub reposu **PRIVATE** olacak, adı `sira-bende`. Ajan yalnızca **YEREL Git** işlemleri yapar: her test edilmiş adım sonunda commit (kullanıcı onayıyla) ve 0.7'de `master` → `main` dal adı değişikliği (kullanıcı onayıyla). GitHub ile ilgili **hiçbir işlem yapmaz**: repo oluşturma, `git remote`, `git push`, `git pull`. Repo adresini, GitHub kullanıcı adını, şifre veya token'ı istemez. `git config` ayarlarına dokunmaz (ad ve e-postayı kullanıcı ayarladı); gerekirse yalnızca `git config user.name` ile tanımlı olduğunu doğrular. GitHub'a gönderme işlemini kullanıcı kendi PowerShell penceresinden yapar (push her gün sonunda veya faz bitince). | Kullanıcı kararı (20 Kasım 2026, güncel hâli). Gizli bilgi ve hesap güvenliği. |
| V28 | Proje yolu `C:\Projeler\sira-bende`. OneDrive içinde çalışılmaz. | `node_modules` ve `.git` klasörlerinde kilitlenme riski; `.env` dosyasının buluta yüklenmesi riski. Kullanıcı kararı (20 Kasım 2026). |
| V29 | **Dış servis veya dış API kullanılmaz.** Projede hiçbir dış servise (ödeme, harita, e-posta, SMS, yapay zekâ, bulut depolama, analitik vb.) istek atan kod yazılmaz; API anahtarı, hesap veya üyelik gerektiren servis eklenmez. Paketsiz doğrudan HTTP istekleri (fetch vb.) için de geçerlidir. Tek istisna V24'teki CDN'ler (Bootstrap, Bootstrap Icons, FullCalendar). İhtiyaç doğarsa önce servisin adı, ücretli olup olmadığı, gerekçesi ve dışarı gidecek veri bildirilir; açık onay olmadan eklenmez. | Kullanıcı kararı (20 Kasım 2026). Maliyet, gizlilik ve bağımlılık kontrolü. |
| V30 | **`.env` dosyasını ajan oluşturmaz, okumaz, içeriğini göstermez ve değiştirmez.** Kullanıcı `.env`'yi `.env.example`'dan elle oluşturup doldurur. Ajan yalnızca hatırlatır ve `.env.example`'a bakarak doldurulacak değişkenleri listeler. Bir değişkenin tanımlı olup olmadığı gerekirse yalnızca "tanımlı / tanımsız" bilgisini veren kodla kontrol edilir; değer asla gösterilmez. MySQL şifresi komuta yazılmaz, terminalde şifre soran komut önerilmez; şifre gerektiren işlemler kullanıcıya MySQL Workbench'te veya kendi PowerShell penceresinde adım adım anlatılır ya da şifreyi `.env`'den okuyan `sequelize-cli` komutları kullanılır. | Kullanıcı kararı (20 Kasım 2026). Gizli bilgi sızıntısını önlemek. |
| V31 | `npm audit`'te **8 moderate** açık var (`glob`, `minimatch`, `uuid`). Kaynakları geliştirme araçları (`sequelize-cli`, `nodemon`) ve `sequelize`'ın alt bağımlılığıdır. `npm audit fix --force` **uygulanmadı**, çünkü paketleri uyumsuz eski sürümlere düşürüyor (sequelize 3.30.0 gibi). Bilinen risk olarak kabul edildi. Sunum öncesi (TASKS 12.3) ve Aşama 3'te yeniden kontrol edilir. Yeni bir **high** veya **critical** açık çıkarsa ajan kullanıcıya bildirir. | Kullanıcı kararı (20 Kasım 2026). Uyumluluk, riskin düşük olması (araçlar production'a girmiyor). |
| V32 | Sunucu yalnızca **`127.0.0.1`** üzerinden dinler (`app.listen(PORT, '127.0.0.1', ...)`). Aynı ağdaki başka cihazlar erişemez. Sunum aynı bilgisayardan yapılacağı için telefon veya başka cihazdan erişim gerekmez. | Kullanıcı kararı (21 Kasım 2026). Geliştirme sunucusunun ağa açılmaması. |
| V33 | **Bütün Git işlemlerini (add, commit, push, branch) kullanıcı kendi PowerShell penceresinden yapar.** Ajan git komutu çalıştırmaya çalışmaz (yalnızca salt okuma gerekirse `git status` gibi bir komut çalıştırabilir, ancak `.git` klasörüne yazma yapan hiçbir komut çalıştırılmaz). Ajan her test edilmiş adımın sonunda yalnızca **önerdiği commit mesajını** yazar. Bu karar V27'nin "ajan yerel commit yapar" kısmının yerine geçer. | Kullanıcı kararı (5 Aralık 2026). Korumalı ortam `.git` klasörüne yazmaya izin vermiyor (0.7'de `HEAD.lock` izin hatası). |

## 5 Aralık 2026 yeniden planlaması (KESİN — kullanıcı kararı)

> **Bu bölümdeki kararlar eski kararlarla çelişirse YENİLERİ GEÇERLİDİR.** Eski satırlar tarihçe için silinmedi; aşağıdaki "Geçersiz kılınanlar" tablosu hangilerinin etkilendiğini gösterir.

| # | Karar |
|---|---|
| V34 | **Süre ve takvim:** 2,5 hafta, haftada 3 gün, günde yaklaşık 3 saat (toplam 8 çalışma günü). Sunum **28 Aralık haftasında**. V25'in 6 haftalık planı geçersizdir. |
| V35 | **Aşama 1 kapsamı (yalnızca bunlar):** kayıt/giriş/çıkış; profil (ad-soyad, şifre); ana sayfa (duyurular, galeri, SSS); footer'da ziyaretçi sayacı, çevrimiçi sayısı ve site haritası linki; tema (LocalStorage); site haritası (`/site-haritasi`, `/sitemap.xml`); platform duyuruları (admin ekler, slug'lı sayfa); galeri (admin yükler, ızgara, tam ekran büyütme, ileri-geri butonları ve klavye okları); SSS (admin ekler, ana sayfada açılır-kapanır); Soru-Cevap (SSS'den ayrı; giriş yapan soru sorar ve cevap yazar, kendi sorusunu/cevabını siler, admin uygunsuz olanı siler, ziyaretçi yalnızca okur; sorular slug'lı); admin paneli (istatistikler, kullanıcı aktif/pasif, çevrimiçi listesi, duyuru/galeri/SSS/soru-cevap yönetimi); çalışma alanı (oluştur, slug, e-postayla üye ekle, 3 rol); görevler (oluştur, dropdown ile kişiye ata, zorluk, son tarih, Atandı → Devam Ediyor → Tamamlandı, süresi geçene "Gecikti" etiketi); puan ve puan sıralaması. **Zaman kalırsa:** dashboard, aylık takvim. **Gerisi Aşama 2.** |
| V36 | **Teknoloji değişti:** Node.js + Express; MySQL + Sequelize; **EJS** (partial, include, `res.locals` middleware'i) + Bootstrap 5; **express-session** (session'da yalnızca `userId`, rol, ad); **csurf**; bcryptjs (async/await); cookie-parser, multer, slugify, express-validator, helmet, express-rate-limit. **Kaldırılacak:** `jsonwebtoken`, `csrf-csrf`, `sequelize-cli`. **Kurulacak:** `express-session`, `csurf`, `ejs`. Klasör yapısı **MVC**: `models`, `controllers`, `routes`, `views`. Ayrı JSON API yoktur; sayfa rotaları vardır (GET sayfa, POST form işlemi). `cors` paketinin akıbeti 1. günde kullanıcı onayıyla belirlenir (aynı origin ve sunucu taraflı sayfa olduğu için gerekmeyebilir). |
| V37 | **Şema yönetimi: `sync({ alter: true })`.** Tablolar migration dosyasıyla değil, modellerden oluşturulur. `sync` sunucu açılışında **çalışmaz**; ayrı komutla çalışır: `npm run db:sync`. Demo veri `bulkCreate` ile: `npm run db:seed`. Hoca derste `sync({ alter: true })` gösterdi. *Uyarı:* `alter: true` MySQL'de her çalışmada tabloyu değiştirir; veri kaybı riski olabilir ve UNIQUE indeksleri çoğaltabilir. Bu yüzden yalnızca geliştirmede ve elle çalıştırılır. |
| V38 | **Bilinen risk (csurf ve npm audit):** `csurf@1.11.0` paketi artık güncellenmiyor (`deprecated`). 6 Aralık 2026 kurulumunda `6 vulnerabilities (2 low, 4 moderate)` çıktı; uyumsuz eski sürümlere düşürdüğü için `npm audit fix --force` **uygulanmadı** (V31 ile aynı ilke). Önlem: `csurf` ile birlikte `sameSite: 'lax'` session cookie'si ve `helmet` kullanılır; sunumdan önce son kontrol oturumunda (S.4) yeniden kontrol edilir. |
| V39 | **Hoca kriterleri düzeltmesi:** Resmî kriter listesi 10 maddedir (Site Map, Ziyaretçi Sayacı, Online Kullanıcı, Duyuru-Haber, Resim Galerisi, Admin Panel ve Yetkilendirme, CSRF, Slugify, Tasarım-Düzen-Emek, Soru-Cevap). `AGENTS.md`'deki "ek teknik isterler" (Migration, token vb.) eski bir varsayımdı, kaldırıldı. **"Token isteri CSRF token'ı ile karşılanıyor"**; oturum session ile tutulur. |
| V40 | **Yetki:** 3 platform rolü: ziyaretçi (girişsiz), kullanıcı, admin. `isAuth` middleware'i: giriş yoksa `/giris?url=<adres>`; girişten sonra o adrese dönülür, **yalnızca `/` ile başlayan ve `//` ile başlamayan adresler** kabul edilir (open redirect koruması). Çıkışta `session.destroy()`. Girişte 15 dakikada 10 deneme sınırı (`express-rate-limit`). Ajanın varsayımı: aynı sınır kayıt formuna da uygulanır; girişte oturum sabitlemeye karşı `session.regenerate()` kullanılır; `isAuth` her istekte `is_active` bilgisini veritabanından kontrol eder (pasif yapılan kullanıcı hemen düşer). |
| V41 | **Veritabanı: 11 tablo** (`users`, `workspaces`, `workspace_members`, `tasks`, `announcements`, `gallery_images`, `faqs`, `questions`, `answers`, `user_sessions`, `visitor_logs`). `AUTO_INCREMENT` id, timestamps, model içinde `validate`, `association` ile ilişkiler, `ON UPDATE CASCADE`. **ON DELETE:** üyelikler ve görevler çalışma alanına `CASCADE`; duyuru, galeri, soru ve cevaplar kullanıcıya `CASCADE`; cevaplar soruya `CASCADE`; görevin atanan ve oluşturan kişisi `SET NULL`. Ajanın varsayımı: `workspace_members.user_id` ve `user_sessions.user_id` de kullanıcıya `CASCADE`. Ayrıntı: `DATABASE.md`. |
| V42 | **Çalışma alanı rolleri:** `workspace_members.role` değerleri `kurucu`, `yonetici`, `uye`. `owner_id` yoktur; oluşturan kişi `kurucu` üye olur. Üye ekleme kurucu ve yöneticiye aittir; rol değiştirme kurucuya. Yardımcı yönetici ve `permissions` alanı yoktur. |
| V43 | **Görev ve puan:** Durumlar `atandi` → `devam_ediyor` → `tamamlandi`. **"Gecikti" veritabanında saklanmaz**; son tarihi geçmiş ve tamamlanmamış görevlere sayfa gösterilirken etiket eklenir (zamanlanmış iş yok). Puan tablosu yoktur: tamamlanan görevlerin zorluğundan hesaplanır (Kolay 5, Orta 10, Zor 20, Çok Zor 30), çalışma alanı bazında toplanır. Gecikme cezası, mazeret, havuz ve tekrar ceza Aşama 2'dedir. Geç tamamlanan görev de puan verir. |
| V44 | **Soft delete kalktı** (`paranoid` yok, `deleted_at` yok). Kullanıcı silinmez, admin tarafından pasifleştirilir. Hesap silme Aşama 2. |
| V45 | **Çevrimiçi takibi:** `user_sessions` tablosunda ziyaretçi başına tek satır (`visitor_id`) tutulur; her **sayfa isteğinde** `last_seen_at` güncellenir (statik dosyalar ve yüklemeler hariç). Son 5 dakikada görülenler çevrimiçidir; `user_id` doluysa üye, boşsa misafirdir. Ayrı heartbeat isteği yoktur. Ziyaretçi sayacı `visitor_logs` ile (günde bir kez, V2) aynen kalır. |
| V46 | **Arayüz:** işlem sonrası toast mesajları (session'da geçici mesaj, "flash"), boş listelerde yönlendiren mesajlar, tek ana renk ve tutarlı başlıklar, her sayfa telefonda da düzgün. |
| V47 | **Çalışma düzeni:** Ayrı bir "son gün" yok. Her gün, o günün özelliği için örnek veri `seed` dosyasına eklenir. Sunumdan önce son kontrol ve prova için kısa bir oturum yapılır. Bir günün işi erken biterse **kullanıcı onayıyla** sonraki günün işine geçilir. Her günün sonunda ajan o gün yazılan kodu dosya dosya, basit Türkçeyle anlatır ve `docs/SUNUM_NOTLARI.md`'ye "olası hoca soruları ve cevapları" ekler. Commit mesajını ajan önerir, git işlemlerini kullanıcı yapar (V33). |
| V48 | **Yüklemeler:** Yalnızca admin yükler: galeri görselleri ve duyuru görselleri; hepsi herkese açıktır (`uploads/public/gallery`, `uploads/public/announcements`). Profil fotoğrafı, çalışma alanı kapağı ve görev eki yoktur; `uploads/private` kullanılmaz. Multer `memoryStorage` ve magic bytes kontrolü (G6) aynen geçerlidir. |
| V49 | **Seed parolaları:** Seed dosyasındaki şifreler koda düz metin yazılmaz; admin parolası `.env` içindeki `ADMIN_PASSWORD`'dan, demo kullanıcıların parolası `DEMO_USER_PASSWORD`'dan okunur. `DEMO_USER_PASSWORD` için `ADMIN_PASSWORD`'a geri dönüş (`\|\|`) yapılmaz; tanımlı değilse `seed.js` çalışmaz ve yalnızca eksik değişken adını belirterek uyarır. `.env.example` buna göre güncellendi. |

### Geçersiz kılınan veya değişen eski kararlar

| Eski karar | Durum |
|---|---|
| K3, K4, K5, K10, K11, K12 | K3 (Aşama 2-3 sunumdan sonra) ve K11, K12 (SSS, hibrit ana sayfa) geçerli. K4 (takvim) ve K17 (dashboard) → "zaman kalırsa". K5 (görev filtreleri) ve K10 (bildirim) → **kapsam dışı** (Aşama 2) |
| K6, K7 | **V43 ile değişti** (ceza ve mazeret yok; puan zorluktan hesaplanır, çalışma alanına özel) |
| K8, K9, K13, K16 | **Kapsam dışı** (davet kodu/bağlantı/talep, ayrılma-devir, çalışma alanı türü, görev havuzu). Üyelik e-posta ile eklemeyle olur |
| K14 | **V42:** 4 rol yerine 3 rol (`kurucu`, `yonetici`, `uye`) |
| K15 | **V43:** `kabul_edildi` ve `iptal` durumları kalktı; "gecikti" etiket olarak hesaplanır |
| T2 (Code First + Migration) | **V37:** migration yok, `sync({alter:true})` |
| T4 (JWT) | **V36, V39:** JWT yok, session + CSRF token |
| T6, T7 | Geçerli (helmet, rate limit, express-validator, multer, slugify) |
| G2, G4, G6, G7, G8 | Geçerli (G4: EJS `<%= %>` otomatik escape ile) |
| G1 | Geçerli |
| G3 | Yalnızca giriş/kayıt (15 dk 10) ve dosya yükleme (dakikada 10) kaldı; davet ve heartbeat sınırları kalktı |
| G5 (`csrf-csrf`, `visitor_id`) | **Geçersiz**; V36, V38 |
| V1, V2, V4, V18, V23 | Geçerli |
| V3, V14, V10, V11 | **V45** ve V43 ile değişti (heartbeat ve zamanlanmış iş yok) |
| V5, V6, V12, V20 | **V42** ile değişti |
| V7 | **V44:** soft delete yok |
| V8, V9, V16 | Kapsam dışı (ceza, mazeret, bonus yok) |
| V13, V24 (FullCalendar) | Yalnızca takvim yapılırsa geçerli; Bootstrap ve Bootstrap Icons CDN'i geçerli |
| V17 (CommonJS) | Geçerli |
| V19 | **Değişti:** tek Express sunucusu geçerli, ama `uploads/private` yok (V48), sayfalar EJS ile sunucuda üretilir |
| V21, V22 | Kapsam dışı (admin çalışma alanı moderasyonu ve hesap silme yok) |
| V25 | **V34** ile değişti |
| V26, V27, V28, V29, V30, V31, V32, V33 | Geçerli (V27'nin commit kısmı V33 ile değişmişti) |

## Kayıp kayıtlar
İlk tasarım konuşmasında bazı soruların yalnızca cevapları korundu: Soru 1 "C + ek düşünce", Soru 2 "2", sonra "3", "yeterli", "3-4", "yeterli", "3". Soru metinleri elde olmadığı için bu cevaplar yorumlanmamalı ve sorular tahmin edilmemelidir.

---

## 7 Aralık 2026 kararları — "Yapboz" tasarım sistemi ve 9 günlük yeni plan (KESİN — kullanıcı kararı)

> **Öncelik kuralı:** Hocanın resmî 10 değerlendirme kriteri (`PRD.md` §9) her şeyden önce gelir. Tasarım veya ek özellikler hiçbir kriteri bozamaz ya da gizleyemez. Aşağıdaki kararlar eski kararlarla (V34, V35, V46, V48) farklılaştığı noktalarda geçerlidir.

| # | Karar |
|---|---|
| V50 | **Sunum tarihi ve süre:** Sunum tarihi **21 Aralık 2026 haftası** olarak güncellendi (V34'teki 28 Aralık haftası değişti). Çalışma takvimine **9. gün** (ek tam gün) eklendi; sonrasında `README.md` ve temiz veritabanıyla prova (`db:sync` + `db:seed`) yapılır. |
| V51 | **Yeni gün sırası (Gün 2–9):** **Gün 2:** Tasarım sistemi + kayıt/giriş/çıkış + CSRF · **Gün 3:** Çalışma alanı, görevler, puan + yeni DB alanları (`workspaces.category`, `tasks.completed_at`; slugify çalışma alanında) · **Gün 4:** Ana sayfa (dashboard) + ziyaretçi açılış sayfası + ziyaretçi sayacı + çevrimiçi sayısı + site haritası (`/site-haritasi`, `/sitemap.xml`) + footer sayıları · **Gün 5:** Duyurular ve SSS (+ ana sayfadaki "Son Duyurular" kartı) · **Gün 6:** Galeri (admin yükleme, tam ekran, ok/klavye) + profil fotoğrafı (`users.avatar`) (+ ana sayfadaki "Galeriden" kartı) · **Gün 7:** Soru-cevap (+ ana sayfadaki "Son Sorular" kartı) · **Gün 8:** Admin paneli (**hocanın bütün 10 kriteri Gün 8 sonunda bitmiş olmalıdır**) · **Gün 9:** Ek tam gün — Görev Havuzu, arama, bildirim zili, rozetler, takvim (takvim en son). |
| V52 | **"Yapboz" tasarım konsepti:** Düz koyu lacivert-gri zemin (`#232742`, arka planda resim yok), cam görünümlü yarı saydam kartlar (`backdrop-filter: blur(14px)`), mercan/turkuaz/mor/sarı/mavi/yeşil renkli ve hafif parlayan SVG yapboz parçaları kullanılır. Her çalışma alanı bir yapboz, her üye bir parçadır; görevler tamamlandıkça üyenin parçası kendi imza rengiyle dolar. **Koyu tema varsayılandır**; açık tema `[data-theme="light"]` ile çalışır ve `localStorage` `sb_theme` anahtarı korunur. Kullanıcıdan görsel istenmez; Bootstrap 5.3 ve Bootstrap Icons korunur, özel tasarım `public/css/main.css` ile üzerine kurulur. |
| V53 | **Fontlar ve CSP (V24/V29 CDN istisnası genişletmesi):** Google Fonts üzerinden **Plus Jakarta Sans** (400, 600, 700, 800 — ana font) ve **Caveat** (600 — yalnızca `"Planla. Paylaş. Başar!"` sloganı için) yüklenir. Helmet CSP'de yalnızca `style-src`'ye `https://fonts.googleapis.com` ve `font-src`'ye `https://fonts.gstatic.com` eklenir; başka alan adı eklenmez ve CSP'nin geri kalanı (`'unsafe-inline'` kapalı) sıkı kalır. |
| V54 | **Ek özellikler (resmî hoca kriteri DEĞİLDİR):** Görev Havuzu (`assigned_to IS NULL` görevler ve yarış durumuna karşı atomik "Sıra bende" alma işlemi), site içi arama (`GET /ara?q=`), bildirim zili, hesaplanan 4 altıgen rozet ve seviye, aylık takvim, profil fotoğrafı (`users.avatar` — V48'deki "profil fotoğrafı yok" kararı Gün 6 için güncellendi) ve çalışma alanı kategori kapakları (`workspaces.category`) **resmî değerlendirme kriteri değildir**, ürünü zenginleştiren ek özelliklerdir. |
| V55 | **Gün 9 sadeleştirmesi (13 Aralık 2026):** Üst bar arama kutusu (`GET /ara`) ve bildirim zili kapsam dışı bırakıldı (`topbar.ejs`'ten kaldırıldı), rozetler yapılmadı. Gün 9 kapsamında Görev Havuzu (`tasks.claimed_at`, `GET /gorev-havuzu`, yarış durumuna karşı tek atomik `UPDATE` ile `POST /gorev-havuzu/:id/al`) uygulandı; kalan ek özellik yalnızca takvimdir. |
| V56 | **Statik dosyalar için sanal yol (`/static`):** Statik dosyalar (`public/`) `/static` sanal yolundan (`/static/css/...`, `/static/js/...`, `/static/img/...`), yüklenen dosyalar (`uploads/public/`) `/uploads` sanal yolundan sunulur; ders notuna uygun olarak gerçek klasör yapısı adreste görünmez. |
