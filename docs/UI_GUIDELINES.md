# UI GUIDELINES — Sıra Bende

> **Güncelleme (5 Aralık 2026, V46):** Arayüz EJS ile sunucuda üretilir; sayfa JS'i yalnızca küçük etkileşimler (tema, galeri görüntüleyici, onay modal'ı) içindir. FullCalendar, bildirim zili, görev filtreleri ve çalışma alanı sekmeleri kapsam dışındadır.

## Genel
- Bootstrap 5 ve Bootstrap Icons CDN'den yüklenir (V24). Özel stiller `public/css/main.css` içindedir; renkler CSS değişkenleriyle tanımlanır.
- **Tek ana renk** kullanılır (Bootstrap `primary`'yi bu renge ayarlayan CSS değişkeni); başlık düzeni tutarlıdır (`h1` sayfa başlığı, `h2` bölüm başlığı).
- Bütün metinler Türkçedir. Tarihler `tr-TR` formatında, Europe/Istanbul saatine göre gösterilir.
- **Her sayfa 360 px genişlikte de kullanılabilir olmalıdır** (mobil öncelikli). Yatay kaydırma olmaz. Tablolar `table-responsive` içinde.
- Açık ve koyu tema: Bootstrap 5.3 `data-bs-theme`. Seçim `localStorage`'da `sb_theme` anahtarıyla saklanır; sayfa yüklenirken `public/js/theme.js` uygular (satır içi script yok, CSP).
- Erişilebilirlik: form etiketleri, yeterli kontrast, anlamlı buton metni veya `aria-label`.

## EJS yapısı
- `server/views/partials/`: `head`, `navbar`, `footer`, `toast` ve ortak parçalar `include` ile eklenir. `res.locals` ile her sayfaya `currentUser`, `flash`, `csrfToken`, `stats` gelir.
- Kullanıcı verisi **yalnızca `<%= %>`** ile yazılır.

## Ortak bileşenler
- **Navbar:** logo, menü (Duyurular, Galeri, Soru-Cevap), tema anahtarı. Giriş yoksa "Giriş" ve "Kayıt"; varsa "Çalışma Alanlarım", "Profil", admin için "Yönetim", "Çıkış" (POST formu).
- **Footer (her sayfada):** "Site Haritası" linki, ziyaretçi sayacı (bugün/toplam), "Şu an çevrimiçi: X (üye Y, misafir Z)". Bu üç öğe hocanın kriterleri olduğu için **her sayfada** bulunur.
- **Toast:** İşlem sonrası mesaj session'da geçici (flash) saklanır, bir sonraki sayfada Bootstrap toast olarak gösterilir. Başarılı → yeşil, hata → kırmızı.
- **Boş liste mesajı:** Açıklama ve yönlendiren buton ("Henüz görev yok — İlk görevi oluştur"; "Henüz soru yok — İlk soruyu sen sor").
- **Onay modal'ı:** Silme gibi geri alınamaz işlemlerden önce Bootstrap modal. Tarayıcının `confirm()` penceresi kullanılmaz.
- **Form doğrulama:** Bootstrap `is-invalid` ve `invalid-feedback`. Hatalı formda girilen değerler (parola hariç) korunur.
- **Hata sayfaları:** 403, 404 ve 500 sayfaları sade ve sunucu ayrıntısı içermez; ana sayfaya dönüş butonu bulunur.

## Sayfa bileşenleri
- **Ana sayfa:** tanıtım bölümü, son duyurular kartları, galeri önizlemesi, SSS akordeonu (Bootstrap collapse).
- **Galeri:** küçük resimler grid'de. Tıklayınca **tam ekran** görüntüleyici açılır; **önceki/sonraki butonları** ve klavyedeki **sol/sağ ok** tuşları ile gezilir, **Esc** ile kapanır. Kodu `public/js/gallery.js` içindedir.
- **Duyuru:** kart listesi ve detay sayfası; içerik düz metin, satır sonları korunur (`white-space: pre-line`).
- **Soru-Cevap:** soru listesi, soru detayı ve cevaplar; giriş yapmamış ziyaretçiye "Cevap yazmak için giriş yap" uyarısı.
- **Çalışma alanı sayfası:** üyeler, görev listesi, puan sıralaması bölümleri; yetkisi olmayan işlemlerin butonları gizlenir (kontrol yine sunucuda).
- **Admin paneli:** yan menü (mobilde açılır), istatistik kartları, tablolar.

## Renk ve etiket eşlemeleri

| Değer | Etiket | Bootstrap sınıfı |
|---|---|---|
| atandi | Atandı | secondary |
| devam_ediyor | Devam Ediyor | primary |
| tamamlandi | Tamamlandı | success |
| (hesaplanan) gecikti | Gecikti | danger |
| kolay / orta / zor / cok_zor | Kolay / Orta / Zor / Çok Zor (5 / 10 / 20 / 30 puan) | success / info / warning / danger |
| kurucu / yonetici / uye | Kurucu / Yönetici / Üye | dark / primary / secondary |

## LocalStorage anahtarları

`sb_` önekiyle başlar; okuma ve yazma `try/catch` içinde yapılır.

| Anahtar | İçerik |
|---|---|
| `sb_theme` | `light` veya `dark` |

(Takvim yapılırsa `sb_calendar_view` eklenir.) **Token, oturum, kişisel veri veya yetki bilgisi LocalStorage'a konmaz.**
