# PRD — Sıra Bende (Ürün Gereksinimleri)

> **Güncelleme (5 Aralık 2026, V34-V49; 7 Aralık 2026, V50-V54):** Sunum tarihi **21 Aralık 2026 haftası** olarak güncellendi ve çalışma takvimi **9 güne** çıkarıldı. Hocanın resmî 10 kriteri (§9) her şeyden önce gelir ve Gün 8 sonunda tamamlanır. "Yapboz" tasarım konseptiyle birlikte kategori kapakları, profil fotoğrafı, dashboard ve Gün 9'daki ek özellikler (Görev Havuzu, arama, bildirim zili, rozetler, takvim) resmî kriter olmayan **ek özellikler** olarak plana dahil edildi.

## 1. Amaç

İnsanların ortak görev ve sorumluluklarını düzenli ve adil biçimde paylaşabileceği, çalışma alanı bazlı bir görev ve sorumluluk yönetim platformu. Bu sürüm bir **ders teslimidir** (Web Programlama); ileride gerçek bir ürüne dönüştürülmesi hedeflenir.

## 2. Hedef kitle

Üniversite öğrencileri ve küçük gruplar: ev arkadaşları, grup projesi, kulüp, küçük ekipler. Aynı kişi bir alanda kurucu, başka bir alanda üye olabilir.

## 3. Aşamalar ve takvim

- **Aşama 1 — Ders teslimi (şu anki hedef):** §5-§8 kapsamı (resmî 10 kriter Gün 8 sonunda tamamlanır). **Süre: 9 çalışma günü; sunum 21 Aralık 2026 haftası.**
- **Gün 9 — Ek özellikler (resmî kriter değil):** Görev Havuzu (`assigned_to` boş görevler), site içi arama, bildirim zili, hesaplanan rozetler ve takvim (takvim en son). Ayrıca Gün 3'te çalışma alanı kategorisi, Gün 4'te dashboard ve Gün 6'da profil fotoğrafı ek özellik olarak yer alır.
- **Aşama 2 (sunumdan sonra):** davet kodu/bağlantı/katılım talebi, görev yorum ve ekleri, ceza ve mazeret, otomatik dağıtım, tekrarlanan görevler, gerçek zamanlı sohbet, e-posta bildirimi, gelişmiş raporlar.
- **Aşama 3:** domain/HTTPS, yedekleme, e-posta doğrulama ve şifre sıfırlama, otomatik test, kalıcı session deposu, gizlilik metinleri.

## 4. Kapsam dışı (Aşama 1'de yapılmayacak)

Davet sistemi, yorumlar ve ekler, ceza ve mazeret, hesap silme, çalışma alanı galerisi/duyurusu/Q&A'sı, çalışma alanı arşivleme ve sahiplik devri, e-posta/SMS, WebSocket, React veya başka SPA framework'ü, JSON API, dış servisler (V29).

## 5. Ziyaretçi ve kullanıcı sistemi

3 platform rolü: **ziyaretçi**, **kullanıcı**, **admin**.

### 5.1 Ziyaretçi (girişsiz)
- Ana sayfa: tanıtım, platform duyuruları, galeri önizlemesi, SSS (açılır-kapanır).
- Duyuru listesi ve slug'lı detay, galeri sayfası, Soru-Cevap sayfaları (yalnızca okur), kayıt ve giriş.
- Site haritası (`/site-haritasi`, `/sitemap.xml`).
- Her sayfanın footer'ında: ziyaretçi sayacı (bugün/toplam), çevrimiçi sayısı, site haritası linki.
- Çalışma alanları, görevler ve profil yalnızca giriş yapmış kullanıcıya açıktır; girişsiz erişimde `/giris?url=...` yönlendirmesi yapılır.

### 5.2 Kullanıcı
- Kayıt, giriş, çıkış.
- Profil: ad-soyad değiştirme, şifre değiştirme (mevcut şifreyle), çalışma alanı bazlı puan özeti.
- Soru sorma, cevap yazma, kendi soru ve cevabını silme.
- Çalışma alanı oluşturma ve üyesi olduğu alanları kullanma.
- Tema (açık/koyu) seçimi, LocalStorage'da saklanır.

### 5.3 Admin
Aşağıdaki §8.8.

## 6. Çalışma alanları

- **Oluşturma:** ad (zorunlu), açıklama (isteğe bağlı). Slug'lı adres üretilir (`/calisma-alanlari/:slug`). Oluşturan kişi **kurucu** olur.
- **Üyelik:** Kurucu veya yönetici, kayıtlı bir kullanıcıyı **e-posta ile** ekler. Yeni üye `uye` olur. Aynı kişi aynı alana iki kez eklenemez.
- **Roller:** Kurucu, Yönetici, Üye. Ayrıntı `BUSINESS_RULES.md` §1. Üye olmayan kişi alanı göremez (404).
- **Alan sayfası:** genel bakış, üyeler, görevler, puan sıralaması.

## 7. Roller (özet)

| Seviye | Rol | Yapabildikleri |
|---|---|---|
| Platform | Ziyaretçi | Yalnızca herkese açık içeriği okur |
| Platform | Kullanıcı | Soru-cevap, profil, çalışma alanı |
| Platform | Admin | Admin paneli: istatistik, kullanıcı aktif/pasif, çevrimiçi listesi, duyuru/galeri/SSS/soru-cevap yönetimi |
| Çalışma alanı | Kurucu | Üye ekleme, rol değiştirme, görev yönetimi |
| Çalışma alanı | Yönetici | Üye ekleme, görev yönetimi |
| Çalışma alanı | Üye | Görevlerini görür ve ilerletir, sıralamayı görür |

## 8. Özellikler

### 8.1 Görevler
- Kurucu veya yönetici görev oluşturur: başlık, açıklama, **atanan kişi (alanın üyeleri arasından dropdown)**, **zorluk** (Kolay, Orta, Zor, Çok Zor), **son tarih**.
- **Durumlar:** Atandı → Devam Ediyor → Tamamlandı. Atanan kişi ilerletir.
- **"Gecikti":** Son tarihi geçmiş ve tamamlanmamış görevlerde sayfa gösterilirken etiket olarak eklenir; veritabanında saklanmaz.
- Kurucu veya yönetici görevi düzenler veya siler.

### 8.2 Puan
- Tamamlanan görevin zorluğuna göre: Kolay 5, Orta 10, Zor 20, Çok Zor 30.
- Çalışma alanı bazında hesaplanır; **puan sıralaması** çalışma alanı sayfasındadır. Alanlar arası ortak sıralama yoktur.
- Profilde alan bazlı puan özeti gösterilir. Ceza yoktur (Aşama 2).

### 8.3 Duyurular
- Yalnızca **admin** ekler, düzenler ve siler. İçerik düz metindir; isteğe bağlı görsel.
- Ana sayfada son duyurular, `/duyurular` liste, `/duyurular/:slug` detay sayfası.
- Yayınlanmamış (taslak) duyuru herkese görünmez.

### 8.4 Galeri
- Admin görsel yükler (jpg, png, webp, en fazla 5 MB).
- Sayfada ızgara görünüm; görsele tıklayınca **tam ekran büyütme**; **ileri-geri butonları ve klavye okları** ile gezinme; Esc ile kapatma.

### 8.5 SSS
- Admin soru-cevap çifti ekler, düzenler, siler, aktif/pasif yapar.
- Ana sayfada açılır-kapanır (akordeon) gösterilir.

### 8.6 Soru-Cevap (SSS'den ayrı)
- Giriş yapan kullanıcı soru sorar; her sorunun slug'lı sayfası vardır (`/sorular/:slug`).
- Giriş yapan kullanıcılar cevap yazar. Herkes **yalnızca kendi** soru ve cevabını silebilir.
- Admin uygunsuz soru ve cevabı siler. Ziyaretçi yalnızca okur.

### 8.7 Ziyaretçi sayacı, çevrimiçi, site haritası, tema
- **Ziyaretçi sayacı:** `visitor_id` cookie'siyle aynı ziyaretçi günde bir kez sayılır; footer'da bugün ve toplam.
- **Çevrimiçi:** her sayfa isteğinde `last_seen_at` güncellenir; son 5 dakikada görülenler sayılır; üye ve misafir ayrı gösterilir.
- **Site haritası:** `/site-haritasi` (HTML) ve `/sitemap.xml` (dinamik).
- **Tema:** açık/koyu, `sb_theme` anahtarıyla LocalStorage'da.

### 8.8 Admin paneli (`/admin`)
İstatistikler (kullanıcı, çalışma alanı, görev, soru sayıları; ziyaretçi sayaçları), kullanıcı listesi ve aktif/pasif yapma (admin kendini pasifleştiremez), çevrimiçi listesi, duyuru yönetimi, galeri yönetimi, SSS yönetimi, soru ve cevap moderasyonu.

### 8.9 Ek özellikler (resmî hoca kriteri değildir, V54)
"Yapboz" tasarım konsepti kapsamında kullanıcı deneyimini güçlendiren ek özellikler: dashboard (Gün 4), çalışma alanı kategori kapakları (Gün 3), profil fotoğrafı (Gün 6) ve Gün 9'da eklenecek Görev Havuzu, arama, bildirim zili, rozetler ile aylık takvim (en son). Resmî 10 kriter (§9) her zaman önceliklidir.

## 9. Hoca kriterleri ve karşılama yerleri

Resmî kriter listesi **10 maddedir** (V39). Ek olarak proje, kullanıcının kararıyla bazı teknik tercihleri de içerir; bunlar resmî kriter değildir.

| Kriter | Nasıl karşılanıyor | Sunumda nerede gösterilir |
|---|---|---|
| Site Map | `/sitemap.xml` + `/site-haritasi` | Footer linki, tarayıcıda `/sitemap.xml` |
| Ziyaretçi Sayacı | `visitor_logs`; aynı ziyaretçi günde 1 kez | Footer (bugün/toplam), admin paneli |
| Online Kullanıcı | `user_sessions.last_seen_at`; son 5 dakika | Footer ve admin çevrimiçi listesi |
| Duyuru-Haber | Platform duyuruları, slug'lı sayfa | Ana sayfa ve `/duyurular/:slug` |
| Resim Galerisi | Admin yükleme + ızgara + tam ekran + ok/klavye gezinme | Ana sayfa ve `/galeri` |
| Admin Panel ve Kullanıcı Yetkilendirmesi | `role` (user/admin), çalışma alanı rolleri, `isAuth`/`isAdmin`/`workspaceAccess` | `/admin`; yetkisiz 403; üye olmayan 404 |
| CSRF | `csurf`, formlarda `_csrf` alanı; **token isteri bununla karşılanır** | Token'sız form gönderip 403 görmek |
| Slugify | Duyuru, soru ve çalışma alanı adresleri; Türkçe karakter; çakışmada `-2` | Adres çubuğu |
| Soru-Cevap | Genel SSS + Soru-Cevap bölümü | Ana sayfa ve `/sorular` |
| Tasarım, Düzen, Emek | Bootstrap 5, responsive, toast mesajları, boş liste mesajları, seed, README, Git geçmişi, `SUNUM_NOTLARI.md` | Mobil görünüm ve GitHub |

**Proje tercihleri (resmî kriter değil):** LocalStorage (tema), Node.js + Express, MySQL + Sequelize (`sync({alter:true})`), EJS, session ile oturum, responsive tasarım.

## 10. Başarı ölçütü

- §9'daki bütün kriterler arayüzde çalışır ve görünür durumdadır.
- Seed ile hazırlanan demo verisiyle baştan sona bir sunum senaryosu oynatılabilir.
- Uygulama mobilde kullanılabilir.
- README'deki adımlarla proje başka bir bilgisayarda kurulabilir.
- Her günün sonunda `docs/SUNUM_NOTLARI.md` güncellenmiştir; yazılan kod açıklanabilir durumdadır.
