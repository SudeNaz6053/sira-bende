# PRD — Sıra Bende (Ürün Gereksinimleri)

## 1. Amaç

İnsanların ortak sorumluluklarını, görevlerini ve iş yüklerini düzenli ve adil biçimde paylaşabileceği çok amaçlı bir görev ve sorumluluk yönetim platformu geliştirmek. Kullanıcının farklı ortamlardaki sorumlulukları tek platformda yönetilir.

## 2. Hedef kitle ve kullanım senaryoları

| Ortam | Örnek |
|---|---|
| Ev | Ev arkadaşları veya aile arasında temizlik, alışveriş ve fatura işleri |
| Üniversite | Grup projeleri ve bitirme projesi görev paylaşımı |
| Öğrenci kulübü | Organizasyon işleri |
| İş ekibi | Görev dağıtımı |
| Etkinlik | Organizasyon ve sorumluluk dağılımı |

Birincil kullanıcılar üniversite öğrencileri ve küçük gruplardır.

**Örnek:** Aynı kişi "Evimiz" çalışma alanında Yönetici, "Bitirme Projesi" alanında Üye, "Yazılım Kulübü" alanında da yardımcı yöneticidir. (Dokümandaki eski "Görevli" ifadesi Yardımcı Yönetici veya Üye rolüne karşılık gelir; ayrı bir rol değildir.)

## 3. Geliştirme aşamaları

### Aşama 1 — Ders teslimi (ŞU ANKİ HEDEF, eksiksiz yapılacak)

Hocanın bütün zorunlu isterleri bu aşamada eksiksiz karşılanır. Kapsam aşağıdaki §5-§8'dir.

### Aşama 2 — Ürün geliştirme (sunumdan sonra)

- Otomatik ve adil görev dağıtım algoritması; gelişmiş iş yükü dengeleme
- Tekrarlanan görevler
- Ortak harcama ve borç takibi
- Gelişmiş puanlama; zamanında tamamlama bonusu
- Gerçek zamanlı sohbet ve gerçek zamanlı bildirimler
- E-posta ve push bildirimleri
- Gelişmiş istatistikler; PDF/CSV raporları

### Aşama 3 — Gerçek ürüne dönüştürme (sunumdan sonra)

- Domain, sunucu, HTTPS
- Yedekleme, loglama ve izleme
- E-posta doğrulama ve şifre sıfırlama
- Üretim güvenliği, otomatik testler
- Gizlilik politikası, kullanım koşulları, kullanıcı geri bildirimleri

## 4. Kapsam dışı (Aşama 1'de YAPILMAYACAK)

- E-posta, SMS ve push bildirimleri (yalnızca uygulama içi bildirim var)
- Şifre sıfırlama ve e-posta doğrulama (e-posta altyapısı gerektiriyor; Aşama 3)
- Gerçek zamanlı iletişim (WebSocket); bildirimler 30 saniyede bir kontrol edilir
- Ayrı bir yardım merkezi (ana sayfadaki SSS yeterli)
- Backend tarafında karmaşık arama motoru (arama ve filtreleme frontend JavaScript'iyle yapılır)
- Otomatik görev dağıtımı, tekrarlanan görevler, harcama takibi, sohbet, raporlar
- Zamanında tamamlama bonusu
- React veya başka bir SPA framework'ü

## 5. Ziyaretçi ve kullanıcı sistemi

### 5.1 Giriş yapmamış ziyaretçi

Hibrit bir ana sayfa görür. Herkese açık içerikler:

- Ürün tanıtımı, özellikler ve "Nasıl çalışır?" bölümü
- Platform duyuruları (liste ve slug'lı detay sayfası)
- Genel galeri
- SSS
- Kayıt ve giriş sayfaları
- Site haritası (`/site-haritasi`) ve `/sitemap.xml`
- Footer'da ziyaretçi sayacı (bugün ve toplam) ile çevrimiçi kullanıcı sayısı

Çalışma alanları, görevler ve üyeler yalnızca yetkili ve giriş yapmış kullanıcılara görünür.

### 5.2 Kayıtlı kullanıcı

- Hesap oluşturma, giriş ve çıkış
- Profil görüntüleme; ad, soyad ve profil fotoğrafı değiştirme
- E-posta ve şifre değiştirme (ikisi de mevcut şifre sorularak)
- Hesabı devre dışı bırakma veya silme (soft delete). Aktif bir çalışma alanının sahibi olan kullanıcı, sahipliği devretmeden veya o çalışma alanını silmeden hesabını silemez.
- Profilde çalışma alanı bazlı puan özeti ve toplam puan

## 6. Çalışma alanları

- **Oluşturma formu:**
  - Zorunlu: ad, tür (Ev, Üniversite Projesi, Ekip, Etkinlik, Diğer).
  - İsteğe bağlı: açıklama, kapak görseli.
- **Adres:** Her çalışma alanının slug'lı bir adresi vardır.
- **Katılım yolları** (üçü birlikte):
  1. Davet bağlantısı
  2. Davet kodu
  3. Yönetici onaylı katılım talebi
  - Davetlerin süresi, kullanım limiti ve iptal seçeneği vardır.
- **Yönetim:** Düzenleme, arşivleme, silme (soft delete), üye davet etme, üye çıkarma, rol yönetimi, üyelikten ayrılma, sahiplik devri.
- **Kurucu kuralı:** Kurucu, sahipliği devretmeden çalışma alanından ayrılamaz.
- **Üyelik:** Kullanıcı birden fazla çalışma alanında bulunabilir. Aynı kullanıcının aynı alana iki üyeliği olamaz.
- **İç menü** (rollere göre işlemler değişir): 1. Genel Bakış, 2. Görevler, 3. Görev Havuzu, 4. Takvim, 5. Üyeler, 6. Duyurular, 7. Galeri, 8. Puan Sıralaması, 9. Soru-Cevap, 10. Ayarlar.

## 7. Roller

Ayrıntılı yetki matrisi `docs/BUSINESS_RULES.md` dosyasındadır.

- **Platform seviyesi — Sistem Yöneticisi (`platform_role = admin`):** Kullanıcıları, çalışma alanlarını, platform duyurularını, SSS'yi ve genel galeriyi yönetir. İçerik moderasyonu yapar. İstatistikleri, ziyaretçi sayılarını ve çevrimiçi kullanıcıları görür.
- **Çalışma alanı seviyesi:**
  - **Kurucu (sahip):** En yüksek yetki. Sahiplik devri, silme, arşivleme, yönetici atama ve rol yetkilerini yönetme.
  - **Yönetici:** Günlük yönetim. Görev, üye, duyuru ve galeri yönetimi; mazeret incelemesi. Sahiplik devri ve nihai silme yetkisi yoktur.
  - **Yardımcı Yönetici:** Yalnızca kendisine verilen yetkilerle çalışır (görev yönetimi, üye yönetimi, içerik yönetimi, mazeret inceleme).
  - **Üye:** Görevleri görür, atanan görevleri kabul eder ve tamamlar, havuzdan görev alır, yorum yazar, soru sorar ve cevaplar, galeriye görsel yükler, kendi puanlarını görür.

## 8. Özellikler

### 8.1 Görev yönetimi

- **Atama yolları:**
  - **Doğrudan atama:** Görevi yetkili kişi belirli bir kullanıcıya atar.
  - **Görev havuzu:** Görevi uygun bir üye gönüllü olarak üstlenir.
- **Görev alanları:** başlık, açıklama, atanan kişi veya havuz, başlangıç tarihi, son teslim tarihi, öncelik, zorluk, durum, dosya veya görsel eki, yorumlar, işlem geçmişi.
- **Öncelik:** Düşük, Orta, Yüksek.
- **Zorluk:** Kolay, Orta, Zor, Çok Zor.
- **Durumlar:** Atandı, Kabul Edildi, Devam Ediyor, Tamamlandı, Gecikti, İptal Edildi.
- **Normal akış:** Atandı → Kabul Edildi → Devam Ediyor → Tamamlandı.
- **Doğrudan atanan görev reddedilebilir.** Ret gerekçeli olmalıdır; reddedilen görev yöneticiye geri döner.
- **Kayıtlar:** Tamamlanma zamanı ve kabul zamanı kaydedilir.
- **Yorumlar:** Herkes kendi yorumunu düzenleyip silebilir. Yetkili yöneticiler uygunsuz yorumları silebilir.
- **İşlem geçmişi:** Görev oluşturma, atama, kabul, ret, durum değişikliği, tarih değişikliği, tamamlanma ve ceza uygulanması kaydedilir.
- **Arama ve filtreleme** frontend JavaScript'iyle yapılır. Filtreler: durum, kişi, tarih, öncelik, zorluk. Backend yalnızca kullanıcının görmeye yetkili olduğu kayıtları döndürür.

### 8.2 Puanlama

| Zorluk | Tamamlama | Gecikme cezası |
|---|---:|---:|
| Kolay | +5 | -5 |
| Orta | +10 | -10 |
| Zor | +20 | -20 |
| Çok Zor | +30 | -30 |

- **Mazeret:** Ceza alan kullanıcı mazeret bildirir, yetkili kişi inceler. Mazeret kabul edilirse ceza ters yönde yeni bir puan kaydıyla geri alınır.
- **Tekrar ceza yok:** Aynı gecikme için birden fazla kez ceza uygulanmaz.
- **Çalışma alanına özel puan:** Puanlar her çalışma alanına özeldir; çalışma alanları arasında ortak sıralama yapılmaz. Profilde toplam puan yalnızca özet olarak gösterilir.
- **Kayıt yöntemi:** Puanlar `point_transactions` tablosunda hareket olarak saklanır. Bu tablodan kayıt silinmez.
- Ayrıntılı kurallar: `docs/BUSINESS_RULES.md`.

### 8.3 Takvim

- Günlük, haftalık ve aylık görünüm.
- Görevlerin başlangıç ve son teslim tarihleri gösterilir; tıklayınca görev detayına geçilir.
- Filtreler: "Benim görevlerim" ve "Çalışma alanı görevleri".
- Takvim ayrı bir sistem değildir; mevcut görevlerin tarih bazlı görünümüdür.

### 8.4 Dashboard

1. **Özet kartları:** Yalnızca kullanıcının sorumlu olduğu görevleri sayar (toplam, devam eden, tamamlanan, geciken).
2. Çalışma alanlarım
3. Yaklaşan görevler
4. Son etkinlikler
5. Hızlı işlemler
6. Çalışma alanlarına göre kişisel puan özeti

### 8.5 Duyurular

- **Platform duyurusu:** Sistem yöneticisi oluşturur. Herkese açık olabilir.
- **Çalışma alanı duyurusu:** Kurucu, yönetici veya yetkili yardımcı yönetici oluşturur. Yalnızca o alanın üyeleri görür.
- **Alanlar:** başlık, içerik, görsel, yayın tarihi, slug. Yayın tarihi boş bırakılan duyuru taslak sayılır.
- Yeni duyuru yayınlanınca ilgili kişilere bildirim gider.

### 8.6 Galeri

- Ana sayfada genel galeri bulunur (admin yönetir); her çalışma alanının da kendi galerisi vardır.
- Üyeler yetkileri doğrultusunda görsel yükler.
- Görseller Bootstrap modal ile büyütülür.
- Yetkili kişiler görsel silebilir.

### 8.7 Soru-Cevap

- **Genel SSS:** Ana sayfada herkese açıktır; admin yönetir.
- **Çalışma alanı Q&A'sı:** Üyeler soru sorar ve cevap verir. Soruların slug'lı adresi vardır. Bir cevap "kabul edilen cevap" olarak işaretlenebilir.

### 8.8 Bildirimler (yalnızca uygulama içi)

- **Örnekler:** Yeni görev atandı, göreve yorum yazıldı, son teslim tarihi yaklaşıyor (24 saat kala), katılım talebi onaylandı veya reddedildi, yeni duyuru, görev gecikti, ceza uygulandı, mazeret sonuçlandı, görev reddedildi.
- Bildirimler okundu veya okunmadı olarak işaretlenebilir; tümü tek seferde okundu yapılabilir.
- Zil ikonunda okunmamış sayısı gösterilir (30 saniyede bir kontrol edilir).

### 8.9 Platform yönetici paneli

Kullanıcı yönetimi, çalışma alanı yönetimi, platform duyuruları, SSS yönetimi, genel galeri, içerik moderasyonu, ziyaretçi istatistikleri (grafik), çevrimiçi kullanıcı sayısı ve listesi, platform istatistikleri.

### 8.10 LocalStorage

Yalnızca hassas olmayan tercihler saklanır: tema (açık/koyu), görev filtre tercihleri, takvim görünümü, son açılan çalışma alanı. Token saklanmaz.

## 9. Hoca kriterleri ve karşılama yerleri

| Kriter | Nasıl karşılanıyor | Sunumda nerede gösterilir |
|---|---|---|
| Site Map | Dinamik `/sitemap.xml` + `/site-haritasi` HTML sayfası | Footer linki ve tarayıcıda `/sitemap.xml` |
| Ziyaretçi Sayacı | `visitor_logs`; aynı ziyaretçi günde 1 kez sayılır | Footer (bugün/toplam) ve admin grafiği |
| Online Kullanıcı | 60 saniyelik heartbeat; son 5 dakikada aktif olanlar sayılır | Footer ve admin listesi |
| Duyuru-Haber | Platform ve çalışma alanı duyuruları, slug'lı adres | Ana sayfa ve `/duyurular/:slug` |
| Resim Galerisi | Multer + lightbox; genel ve çalışma alanı galerileri | Ana sayfa ve çalışma alanı galerisi |
| Admin Panel ve Yetkilendirme | `platform_role` ve çalışma alanı rolleri; backend middleware | `/admin`; yetkisiz erişimde 403 |
| CSRF | `csrf-csrf`, `X-CSRF-Token` header'ı | Token'sız istek gönderip 403 aldığını canlı göstermek |
| Slugify | Duyuru, çalışma alanı ve soru adresleri; Türkçe karakter desteği; çakışmada `-2` eki | Adres çubuğu |
| Soru-Cevap | Genel SSS + çalışma alanı Q&A | Ana sayfa ve Soru-Cevap sekmesi |
| Tasarım, Düzen, Emek | Bootstrap 5, responsive, boş liste mesajları, bildirim mesajları, seeder, README, Git geçmişi | Mobil görünüm ve GitHub |
| LocalStorage | Tema, filtre ve takvim tercihleri | Tema değiştirip sayfayı yenilemek |
| Token tabanlı kimlik doğrulama | HttpOnly cookie içinde JWT | Tarayıcı DevTools → Cookies |
| Sequelize ve Migration | `server/migrations`, `npx sequelize-cli db:migrate` | Kod ve terminal |

## 10. Başarı ölçütü (Aşama 1 tamamlanmış sayılır)

- §9'daki bütün kriterler arayüzde çalışır ve görünür durumdadır.
- Seeder ile hazırlanan demo verisi üzerinde baştan sona bir sunum senaryosu sorunsuz oynatılabilir (`docs/TASKS.md` son bölüm).
- Uygulama mobilde kullanılabilir durumdadır.
- README'deki adımlarla proje başka bir bilgisayarda kurulabilir.
