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

## Kayıp kayıtlar
İlk tasarım konuşmasında bazı soruların yalnızca cevapları korundu: Soru 1 "C + ek düşünce", Soru 2 "2", sonra "3", "yeterli", "3-4", "yeterli", "3". Soru metinleri elde olmadığı için bu cevaplar yorumlanmamalı ve sorular tahmin edilmemelidir.
