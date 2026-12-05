# UI GUIDELINES — Sıra Bende

## Genel
- Bootstrap 5 ve Bootstrap Icons CDN üzerinden yüklenir. Özel stiller `client/css/main.css` dosyasında tutulur, renkler CSS değişkenleriyle tanımlanır.
- Bütün arayüz metinleri Türkçedir. Tarihler `tr-TR` formatında, Europe/Istanbul saatine göre gösterilir.
- Tasarım mobil öncelikli ve responsive'dir; 360 px genişlikte de kullanılabilmelidir.
- Açık ve koyu tema desteklenir (Bootstrap 5.3 `data-bs-theme`). Seçilen tema LocalStorage'da saklanır.
- Erişilebilirlik: form etiketleri, yeterli kontrast, butonlar için anlamlı metin veya `aria-label`.

## Ortak bileşenler
- **Navbar:**
  - Logo, ana menü ve tema anahtarı.
  - Giriş yapılmışsa bildirim zili (okunmamış sayısıyla) ve kullanıcı menüsü.
- **Footer:**
  - "Site Haritası" linki, ziyaretçi sayacı (bugün/toplam), "Şu an çevrimiçi: X (üye Y, misafir Z)".
  - Bu üç öğe hocanın kriterleri olduğu için **her sayfada** bulunur.
- **Çalışma alanı sayfası:**
  - Masaüstünde sol menü, mobilde açılır menü (offcanvas).
  - 10 sekme: Genel Bakış, Görevler, Görev Havuzu, Takvim, Üyeler, Duyurular, Galeri, Puan Sıralaması, Soru-Cevap, Ayarlar.
  - Yetkisi olmayan işlemlerin butonları gizlenir; kontrol yine de backend'de yapılır.
- **Geri bildirim:**
  - Toast: başarılı veya hatalı işlem mesajı.
  - Spinner: yükleniyor göstergesi.
  - Boş liste mesajı: açıklama ve uygun bir buton ("Henüz görev yok — İlk görevi oluştur").
  - Silme gibi geri alınamaz işlemlerden önce Bootstrap onay modal'ı. Tarayıcının `confirm()` penceresi kullanılmaz.
- **Form doğrulama:** Bootstrap `is-invalid` ve `invalid-feedback` ile yapılır. Backend'den gelen `errors` dizisi ilgili alanın altında gösterilir.
- **Galeri:** Görseller grid'de küçük resim olarak gösterilir, tıklayınca modal'da büyütülür.
- **Takvim:** FullCalendar, Türkçe dil ayarıyla kullanılır; gün, hafta ve ay görünümleri vardır. Renkler görev durumuna göre seçilir.

## Renk ve etiket eşlemeleri

| Değer | Etiket | Bootstrap sınıfı |
|---|---|---|
| atandi | Atandı (havuz görevi için "Havuzda") | secondary |
| kabul_edildi | Kabul Edildi | info |
| devam_ediyor | Devam Ediyor | primary |
| tamamlandi | Tamamlandı | success |
| gecikti | Gecikti | danger |
| iptal | İptal Edildi | dark |
| dusuk / orta / yuksek | Düşük / Orta / Yüksek | success / warning / danger |
| kolay / orta / zor / cok_zor | Kolay / Orta / Zor / Çok Zor (+5 / +10 / +20 / +30) | |

## LocalStorage anahtarları (`client/js/storage.js`)

Bütün anahtarlar `sb_` önekiyle başlar. Okuma ve yazma işlemleri `try/catch` içinde yapılır.

| Anahtar | İçerik |
|---|---|
| `sb_theme` | `light` veya `dark` |
| `sb_task_filters_<workspaceId>` | Son kullanılan filtreler (JSON) |
| `sb_calendar_view` | `dayGridMonth`, `timeGridWeek` veya `timeGridDay` |
| `sb_last_workspace` | Son açılan çalışma alanının slug'ı |

**Token, kişisel veri veya yetki bilgisi LocalStorage'a konmaz.**

## Görev arama ve filtreleme (`client/js/filters.js`)
- Liste bir kez çekilir; filtreleme tarayıcıda yapılır.
- Filtreler: metin araması (başlık ve açıklama), durum, kişi, tarih aralığı, öncelik, zorluk.
- Filtreler LocalStorage'a kaydedilir. "Filtreleri temizle" butonu bulunur.
