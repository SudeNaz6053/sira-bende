# Sıra Bende

**Sıra Bende — ortak görevleri adil paylaştıran platform.** Öğrenci evi, üniversite ders grubu, öğrenci kulübü ve iş ekibi gibi ortak yaşam veya çalışma ortamlarında görevlerin kimde olduğunu şeffaf biçimde takip etmeyi, iş yükünü zorluk puanlarına göre dengelemeyi ve sahipsiz işleri gönüllü görev havuzuyla paylaşmayı sağlayan web tabanlı bir görev ve sorumluluk yönetim platformudur.

---

## Ekran Görüntüleri

> Uygulama ekran görüntüleri `docs/screenshots/` klasöründe yer alacaktır.

---

## Özellikler

### Ders Değerlendirme Kriterleri

- **Site Haritası:** Kullanıcılar için `/site-haritasi` HTML sayfası ve arama motorları için yalnızca herkese açık adresleri içeren dinamik `/sitemap.xml` çıktısı.
- **Ziyaretçi Sayacı:** Çerez (`sb_visited`) tabanlı günlük tekil ve toplam ziyaretçi sayacı; gizlilik gereği IP adresi saklanmaz.
- **Online Kullanıcı Sayısı:** Son 5 dakika içinde aktif olan çevrimiçi kişilerin üye ve misafir kırılımıyla alt bilgide (footer) ve admin panelinde gösterimi.
- **Duyuru-Haber Modülü:** Herkese açık sayfalı duyuru listesi (`/duyurular`), duyuru detay sayfaları (`/duyurular/:slug`) ve admin panelinden yayın/taslak yönetimi.
- **Resim Galerisi:** Eşit kare ızgara görünümü (`/galeri`), klavye ve ok tuşlarıyla gezilebilen tam ekran görüntüleyici ve admin görsel yükleme/silme yönetimi.
- **Admin Paneli ve Kullanıcı Yetkilendirmesi:** Genel istatistik kartları, son 7 gün SVG ziyaretçi grafiği, kullanıcı aktif/pasif ve platform rolü (`user` / `admin`) yönetimi, soru moderasyonu ve çevrimiçi listesi; sunucu tarafında çift katmanlı yetki kontrolü.
- **CSRF Koruması:** Oturum tabanlı `csurf` ile tüm `POST` formlarında (giriş, çıkış ve dosya yükleme rotaları dahil) gizli `_csrf` token doğrulaması.
- **Slugify:** Çalışma alanları, duyurular ve topluluk sorularında Türkçe karakter uyumlu ve çakışma korumalı (`-2`, `-3`) okunabilir adres üretimi.
- **Soru-Cevap:** Herkese açık topluluk soru-cevap modülü (`/sorular`, `/sorular/:slug`) ve açılır-kapanır Sıkça Sorulan Sorular (`/sss`) sayfası.
- **Tasarım:** Özgün **Yapboz** teması (üye katkısına göre dolan SVG yapboz kapakları ve cam görünümlü kartlar), koyu/açık tema seçeneği ve mobil uyumlu (responsive) yerleşim.

### Ek Özellikler

- **Çalışma Alanları ve Roller:** Bir kullanıcının birden fazla çalışma alanına katılabilmesi ve her alanda ayrı bir role (`kurucu`, `yonetici`, `uye`) sahip olabilmesi.
- **Görevler ve Adil Puan Sistemi:** Üç sütunlu görev panosu (`Atandı`, `Devam Ediyor`, `Tamamlandı`), görev zorluğuna göre otomatik puan hesabı (**Kolay: 5**, **Orta: 10**, **Zor: 20**, **Çok Zor: 30** puan) ve her **300 puanda bir** yükselen seviye sistemi.
- **Görev Havuzu:** Kimseye atanmamış görevlerin toplandığı `/gorev-havuzu` sayfası ve yarış durumuna (race condition) karşı tek atomik sorguyla çalışan *"Sıra bende!"* görev üstlenme özelliği.
- **Takvim:** Harici takvim kütüphanesi kullanmadan (`Intl.DateTimeFormat`, `Europe/Istanbul`) aylık görev takvimi (`/takvim`), günün görevleri paneli ve ana sayfa mini takvimi.
- **Profil ve Hesap Özellikleri:** Profil fotoğrafı yükleme (fotoğraf yoksa baş harf avatarı), mevcut parola doğrulamalı şifre değiştirme ve girişte **"Beni hatırla"** seçeneği.

---

## Kullanılan Teknolojiler

| Katman | Teknoloji ve Sürüm |
|---|---|
| Çalışma Ortamı ve Sunucu | Node.js (CommonJS), Express `^5.3.0` |
| Veritabanı ve ORM | MySQL 8, Sequelize `^6.37.8`, `mysql2` `^3.24.6` |
| Görünüm ve Arayüz | EJS `^7.0.2`, Bootstrap `5.3.3` (CDN), Bootstrap Icons `1.11.3` (CDN), Saf CSS, Vanilla JS |
| Oturum, Çerez ve Yardımcılar | `express-session` `^1.19.0`, `cookie-parser` `^1.4.7`, `slugify` `^1.6.9`, `dotenv` `^18.0.10` |
| Güvenlik ve Dosya Yükleme | `helmet` `^8.3.0`, `csurf` `^1.11.0`, `bcryptjs` `^3.0.3`, `express-validator` `^7.3.2`, `express-rate-limit` `^8.7.5`, `multer` `^2.5.0` |
| Geliştirme Aracı | `nodemon` `^3.1.14` |

---

## Kurulum Adımları

1. Bilgisayarınızda **Node.js** (LTS) ve **MySQL 8** kurulu ve çalışır durumda olmalıdır.
2. Proje kök dizininde bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
3. Proje kök dizinindeki `.env.example` dosyasını kopyalayıp `.env` adıyla kaydedin ve içindeki tüm değişkenlere (`PORT`, `NODE_ENV`, `APP_URL`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `SESSION_SECRET`, `COOKIE_SECURE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_USER_PASSWORD`) **kendi değerlerinizi yazın**.
4. MySQL üzerinde yeni bir veritabanı (`utf8mb4` / `utf8mb4_unicode_ci`) oluşturun; veritabanı adı `.env` dosyasındaki `DB_NAME` değişkeniyle aynı olmalıdır.
5. Tabloları oluşturmak ve örnek demo verilerini yüklemek için sırasıyla şu komutları çalıştırın:
   ```bash
   npm run db:sync
   npm run db:seed
   ```
6. Sunucuyu başlatın:
   - Geliştirme ortamı için (`nodemon` ile çalışır, kod değişince sunucu kendiliğinden yeniden başlar):
     ```bash
     npm run dev
     ```
   - Normal çalıştırma için (`node` ile doğrudan çalışır):
     ```bash
     npm start
     ```
   Geliştirme sırasında otomatik yeniden başlatma hız kazandırırken, normal çalıştırmada dosya izleme yükü olmadan uygulamanın doğrudan `node` ile kararlı biçimde çalışması için bu iki komut ayrılmıştır.
7. Tarayıcınızda `http://localhost:3000` adresini (veya `.env` dosyasındaki `PORT` değerine karşılık gelen adresi) açın.

---

## Demo Hesaplar

`npm run db:seed` komutu çalıştırıldığında aşağıdaki hesaplar oluşturulur:

- **Sistem Yöneticisi (`admin`):** `.env` dosyasındaki `ADMIN_EMAIL` değeri (`.env.example` içinde `admin@sirabende.test`)
- **Demo Kullanıcılar (`user`):**
  - `ayse@sirabende.test`
  - `mehmet@sirabende.test`
  - `zeynep@sirabende.test`
  - `can@sirabende.test`
  - `elif@sirabende.test`

Demo şifreler `.env` dosyasındaki `DEMO_USER_PASSWORD`, admin şifresi `ADMIN_PASSWORD` değişkenindedir.

---

## Klasör Yapısı

```text
sira-bende/
├── server/
│   ├── app.js             # Express uygulama girişi, güvenlik katmanı ve rota bağlantıları
│   ├── config/            # Sequelize MySQL veritabanı bağlantı ayarı
│   ├── controllers/       # İstekleri işleyen, iş kurallarını yürüten ve yanıt üreten denetleyiciler
│   ├── models/            # 11 Sequelize modeli ve tablo ilişkileri
│   ├── routes/            # Sayfa adresleri ve middleware zinciri tanımları
│   ├── middleware/        # Yetki, CSRF, hız sınırı, yükleme, ziyaretçi sayacı ve hata yakalayıcı
│   ├── validators/        # Form verileri için express-validator doğrulama kuralları
│   ├── services/          # Ana sayfa ve kullanıcı paneli veri hazırlama servisi
│   ├── utils/             # Puan/seviye, yapboz SVG, takvim, slug, flash, dosya imzası ve AppError yardımcıları
│   ├── scripts/           # Veritabanı şema eşitleme (sync.js) ve demo veri (seed.js) betikleri
│   └── views/             # Sunucu tarafında üretilen EJS sayfa şablonları (admin ve hata sayfaları dahil)
│       └── partials/      # Tekrar eden parçalar: yan menü, üst bar, alt bilgi, yapboz kapak, avatar vb.
├── public/
│   ├── css/               # Yapboz tasarım sistemi ve koyu/açık tema stilleri
│   ├── js/                # Tema seçimi, galeri görüntüleyici ve onay modalları için istemci betikleri
│   └── img/               # Uygulama içi statik görseller
├── uploads/               # Yüklenen galeri ve profil görsellerinin tutulduğu yerel klasör (Git dışı)
└── docs/                  # Proje gereksinim, mimari, veritabanı, güvenlik ve sunum dokümanları
```

> **Not:** `public` klasörü adreste kök yoldan (`/css`, `/js`, `/img`), `uploads/public` klasörü ise `/uploads` sanal yolu ile sunulur; gerçek klasör adları (`public`, `uploads/public`) adreste görünmez.

---

## Güvenlik Özeti

- **Parola Güvenliği (`bcryptjs`):** Parolalar düz metin saklanmaz; `async/await` ile hash'lenir ve girişte zamanlama saldırısına (user enumeration) karşı sabit süreli doğrulama uygulanır.
- **Oturum Yenileme (`express-session`):** Giriş, kayıt ve şifre değişiminde oturum sabitleme (session fixation) saldırısını önlemek için `session.regenerate()` çalıştırılır; oturum çerezi `httpOnly` ve `sameSite: 'lax'` ayarlarıyla korunur.
- **CSRF Koruması (`csurf`):** Veri değiştiren tüm `POST` formları (dosya yükleme formları dahil) oturuma bağlı gizli `_csrf` alanı ile doğrulanır; geçersiz istekler `403` ile reddedilir.
- **Hız Sınırlandırma (`express-rate-limit`):** Giriş, kayıt, şifre değiştirme, soru/cevap gönderme ve dosya yükleme uçlarında brute-force ve spam denemelerine karşı istek sınırı bulunur.
- **Güvenlik Başlıkları ve CSP (`helmet`):** `X-Powered-By` başlığı kapalıdır; sıkı İçerik Güvenlik Politikası (CSP) satır içi `<script>` çalıştırılmasını engeller ve tüm kullanıcı çıktıları EJS `<%= %>` ile otomatik escape edilir.
- **Sunucu Taraflı Yetki ve IDOR Koruması:** Korumalı rotalar çift katmanlı `isAuth` / `isAdmin` ve çalışma alanı bazlı `workspaceAccess` ile denetlenir; kayıtlar alan ve sahiplik koşuluyla sorgulanır, üye olunmayan çalışma alanlarında varlığı gizlemek için `404` döndürülür.
- **Dosya Yükleme Kontrolü (`multer`):** Yüklenen görseller bellekte (`memoryStorage`) boyut, uzantı/MIME tipi ve gerçek dosya imzası (**magic bytes**) kontrolünden geçirilir, ardından rastgele UUID adıyla kaydedilir.
- **Statik Dosyalar ve Sanal Yol İzolasyonu:** Yalnızca statik varlıklar ve `/uploads` sanal yolu dışarıya açılır; sunucu kaynak kodları, `.env` dosyası ve diskteki gerçek klasör yapısı tarayıcıdan erişilemez.

Ayrıntılı güvenlik kuralları ve kod kontrol listesi için [docs/SECURITY.md](docs/SECURITY.md) dosyasına bakabilirsiniz.

---

## Dokümanlar

- [docs/PRD.md](docs/PRD.md) — Ürün gereksinimleri, proje kapsamı ve 10 ders değerlendirme kriterinin karşılıkları.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Sunucu taraflı MVC mimarisi, middleware sırası ve katman yapısı.
- [docs/DATABASE.md](docs/DATABASE.md) — 11 MySQL tablosunun şeması, sütun tipleri ve ilişki kuralları.
- [docs/BUSINESS_RULES.md](docs/BUSINESS_RULES.md) — Rol yetki matrisi, görev durum geçişleri ve puan/seviye kuralları.
- [docs/SECURITY.md](docs/SECURITY.md) — Kimlik doğrulama, oturum, CSRF, CSP, IDOR, dosya yükleme ve loglama kuralları.
- [docs/API.md](docs/API.md) — Uygulamadaki tüm `GET` ve `POST` sayfa rotaları ile erişim düzeyleri.
- [docs/UI_GUIDELINES.md](docs/UI_GUIDELINES.md) — "Yapboz" tasarım konsepti, renk sistemi, tipografi ve arayüz ilkeleri.
- [docs/DECISIONS.md](docs/DECISIONS.md) — Proje boyunca alınan teknik, mimari ve kapsam kararlarının kaydı.
- [docs/TASKS.md](docs/TASKS.md) — Günlük geliştirme yol haritası, tamamlanan adımlar ve bekleyen işler.
- [docs/SUNUM_NOTLARI.md](docs/SUNUM_NOTLARI.md) — Sunum hazırlığı için olası hoca soruları, cevapları ve ders notu eşlemeleri.

---

## Hazırlayan

**Sude Naz Öztoprak** — Web Programlama dersi, 2026.
