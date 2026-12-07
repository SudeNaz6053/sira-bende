# UI GUIDELINES — Sıra Bende

> **Güncelleme (5 Aralık 2026, V46; 7 Aralık 2026, V52-V54):** Arayüz EJS ile sunucuda üretilir; sayfa JS'i yalnızca küçük etkileşimler (tema, mobil yan menü, galeri görüntüleyici, onay modal'ı ve Gün 9 özellikleri) içindir. Konsept **"Yapboz"** olarak kesinleşmiştir. **Hocanın resmî 10 değerlendirme kriteri (`PRD.md` §9) her şeyden önce gelir**; tasarım hiçbir kriteri bozamaz veya gizleyemez.

## Genel ve Tasarım Konsepti ("Yapboz")
- **Fikir:** Her çalışma alanı bir yapboz, her üye bir parçadır; görevler tamamlandıkça parçalar üyenin imza rengiyle dolar. Arka planda görsel kullanılmaz; düz zemin üzerinde cam görünümlü yarı saydam kartlar ve hafif parlayan SVG yapboz parçaları yer alır. Kullanıcıdan görsel istenmez.
- Bootstrap 5.3 ve Bootstrap Icons CDN'den yüklenir (V24); özel tasarım onların üzerine `public/css/main.css` ile CSS değişkenleri üzerinden kurulur.
- **Fontlar (Google Fonts, V53):** Ana font **`Plus Jakarta Sans`** (`400, 600, 700, 800`); yalnızca `"Planla. Paylaş. Başar!"` sloganı için **`Caveat`** (`600`, `.sb-slogan`) kullanılır. Başlık düzeni tutarlıdır (`h1` sayfa başlığı, `h2` bölüm başlığı).
- Bütün metinler Türkçedir. Tarihler `tr-TR` formatında, `Europe/Istanbul` saatine göre gösterilir.
- **Her sayfa 360 px genişlikte de kullanılabilir olmalıdır** (mobil öncelikli). Yatay kaydırma olmaz; dar ekranda sütunlar alt alta dizilir, yan menü gizlenip üstteki menü butonuyla açılır. Tablolar `table-responsive` içindedir.
- **Tema (Varsayılan Koyu):** Koyu tema varsayılandır (`:root` / `[data-theme="dark"]`); açık tema `[data-theme="light"]` ile çalışır (`data-bs-theme` de eşzamanlı güncellenir). Seçim `localStorage`'da `sb_theme` anahtarıyla saklanır; sayfa yüklenirken `public/js/theme.js` uygular. Satır içi `<script>`, `onclick=` ve satır içi `style=""` kullanılmaz (Helmet sıkı CSP uyumu).
- **Erişilebilirlik:** Form etiketleri, **en az 4.5:1 metin kontrastı**, belirgin klavye odağı (`:focus-visible`), anlamlı buton metni veya `aria-label` zorunludur.

## Renk Sistemi, Kategoriler ve Hazır Sınıflar

### Tema yüzeyleri ve vurgu renkleri
| Alan | Koyu tema (varsayılan) | Açık tema (`[data-theme="light"]`) |
|---|---|---|
| Sayfa zemini (`--sb-bg`) | `#232742` | `#eef0f7` |
| Yan menü (`--sb-sidebar-bg`) | `#1b1e35` | `#ffffff` |
| Cam kart (`--sb-card-bg`) | `rgba(255, 255, 255, 0.07)` + `blur(14px)` | `rgba(255, 255, 255, 0.75)` + `blur(14px)` |
| Kart kenarlığı (`--sb-card-border`) | `rgba(255, 255, 255, 0.12)` | `rgba(35, 39, 66, 0.10)` |
| Ana metin (`--sb-text`) | `#eef0fa` | `#232742` |
| İkincil metin (`--sb-text-muted`) | `#aab0cc` | `#545a78` |

- **Vurgu renkleri:** Mercan `#ff7a59`, Turkuaz `#2ec4b6`, Mor `#8b7cf6` (birincil buton kontrast tonu `#6351e8`), Sarı `#ffb547`, Mavi `#5b8def`, Yeşil `#4cc38a`.
- **Köşe yuvarlaklığı ve gölge:** Kartlar `18px`, butonlar ve girdiler `12px`; gölgeler yumuşaktır.
- **Üye imza paleti (8 renk, `user.id`'ye göre seçilir, tabloda tutulmaz):** `#ff7a59`, `#2ec4b6`, `#8b7cf6`, `#ffb547`, `#5b8def`, `#4cc38a`, `#f06aa6`, `#9bd14b` (`.sb-member-1` .. `.sb-member-8`).

### Çalışma alanı kategori renk çiftleri ve ikonları
| Kategori (`workspaces.category`) | Renk çifti | Bootstrap İkonu |
|---|---|---|
| `ev` | Mercan + Turkuaz | `bi-house` |
| `proje` | Mavi + Mor | `bi-briefcase` |
| `ders` | Mor + Sarı | `bi-book` |
| `seyahat` | Turkuaz + Sarı | `bi-airplane` |
| `spor` | Yeşil + Turkuaz | `bi-bicycle` |
| `diger` | Mor + Mavi | `bi-puzzle` |

### Hazır CSS sınıfları (`public/css/main.css`)
- `.sb-card`: Cam görünümlü kart (`18px` köşe, yarı saydam zemin, kenarlık, `backdrop-filter: blur(14px)`). Kesik çizgili ekleme kartları için `.sb-card--dashed`.
- `.sb-btn-primary`: Mor ana aksiyon butonu (`12px` köşe, yüksek kontrastlı beyaz metin).
- `.sb-btn-ghost`: Yarı saydam, kenarlıklı ikincil buton.
- `.sb-progress`: İnce, yuvarlak ilerleme çubuğu (`<progress>` veya kapsayıcı olarak).
- `.sb-chip`: Küçük yuvarlak etiket (vurgu rengi değiştiricileri: `.sb-chip--coral`, `--turquoise`, `--purple`, `--yellow`, `--blue`, `--green`).
- `.sb-avatar`: Baş harfli veya profil fotoğraflı yuvarlak (renk `--sb-avatar-color` değişkeninden ve `.sb-member-1..8` sınıflarından gelir).
- `.sb-empty`: Boş liste mesajı — soluk yapboz ikonu (`bi-puzzle`) + kısa açıklama + varsa yönlendiren buton (hoca kriteri 10).

### Animasyon kuralları
- Kartlar üzerine gelince hafifçe yükselir; yapboz parçaları hafif parlar; büyük yapbozdaki çıkmış parça yavaşça yukarı-aşağı süzülür.
- **Bütün hareket ve geçişler `@media (prefers-reduced-motion: reduce)` içinde kapatılır.**
- Satır içi `<script>` veya `onclick=` kesinlikle yoktur; tüm JS `public/js/` altındadır.

## EJS yapısı
- `server/views/partials/`: `head`, `sidebar`, `topbar`, `footer`, `toast`, `puzzle-hero` ve ortak parçalar `include` ile eklenir. `res.locals` ile her sayfaya `currentUser`, `flash`, `csrfToken`, `stats` gelir.
- Kullanıcı verisi **yalnızca `<%= %>`** ile yazılır.

## Ortak bileşenler (Çerçeve)
- **Yan menü (`sidebar.ejs`):** Sol sabit menü; üstte logo (yapboz parçası içinde tik) ve "Sıra Bende". Giriş yapmış kullanıcıda: Ana Sayfa, Çalışma Alanlarım, Görevlerim, Görev Havuzu, Takvim, Galeri, Duyurular, Soru-Cevap, SSS, Profilim, Ayarlar (+ admin ise Admin Paneli) ve altta "Bugün X görevin var" kartı (`bi-rocket-takeoff` + "Görevlerime git"). Ziyaretçide: Ana Sayfa, Duyurular, Galeri, Soru-Cevap, SSS, Giriş Yap, Kayıt Ol. Aktif sayfa vurgulanır.
- **Üst çubuk (`topbar.ejs`):** Arama formu (`GET /ara`, `name="q"`), bildirim zili (`aria-label`'lı), tema değiştirme butonu, giriş varsa profil yuvarlağı (baş harfler/avatar) ve çıkış (POST formu); ziyaretçide zil ve profil yerine Giriş Yap butonu.
- **Footer (`footer.ejs` — giriş/kayıt dahil BÜTÜN sayfalarda):** Her sayfanın en altında ince, cam görünümlü çubuk: *"Bugün X · Toplam Y ziyaretçi · Şu an çevrimiçi: Z · Site Haritası (`/site-haritasi`) · © 2026 Sıra Bende"* (üye/misafir detayı ve XML erişimi korunur). Ziyaretçi sayacı, çevrimiçi sayısı ve Site Haritası hocanın kriterleri olduğu için **her sayfada** görünür.
- **Toast (`toast.ejs`):** İşlem sonrası mesaj session'da geçici (flash) saklanır, bir sonraki sayfada Bootstrap toast olarak gösterilir. Başarılı → yeşil, hata → kırmızı. Her bildirim toast ile verilir.
- **Boş liste mesajı (`.sb-empty`):** Her liste boşsa `.sb-empty` ile açıklama ve varsa yönlendiren buton gösterilir ("Henüz görev yok — İlk görevi oluştur"; "Henüz soru yok — İlk soruyu sen sor").
- **Onay modal'ı:** Silme gibi geri alınamaz işlemlerden önce Bootstrap modal. Tarayıcının `confirm()` penceresi kullanılmaz.
- **Form doğrulama:** Tarayıcının varsayılan balonlarını kapatmak için formlarda `novalidate` kullanılır; HTML5 doğrulama özellikleri (`required`, `minlength`, `maxlength`, `type`, `pattern`) korunur ve her sayfada ortak yüklenen `public/js/forms.js` tarafından `input.validity` üzerinden kontrol edilir. Kullanıcı bir kutudan çıkınca (`blur`) alan geçersizse `is-invalid`, `aria-invalid="true"` ve `aria-describedby` ile bağlı Türkçe hata mesajı gösterilir; hata gösterildikten sonra yazarken anlık kontrol edilir ve düzelince kalkar; şifre tekrarı uyuşmuyorsa *"Şifreler eşleşmiyor."* gösterilir; gönderimde geçersiz alan varsa form durdurulup ilk hatalı alana odaklanılır. Sunucudan dönen alan hataları ve genel hata kutusu da kullanıcı yazmaya başlayınca temizlenir (parola hariç eski değerler korunur); **asıl doğrulama her zaman sunucuda `express-validator` ile yapılır.**
- **Hata sayfaları:** 403, 404 ve 500 sayfaları ortak çerçeveyi ve footer'ı kullanır, sunucu ayrıntısı içermez; ana sayfaya dönüş butonu bulunur. 404 sayfasında *"Bu parça yerinde yok"* mesajı ve düşmüş bir yapboz parçası yer alır.

## Sayfa yerleşimleri ve bileşenleri

### 1. Dashboard yerleşimi (giriş yapmış kullanıcı için `/` — Gün 4'te doldurulacak)
- **Sol:** Sabit yan menü; en altında *"Bugün X görevin var"* kartı (`bi-rocket-takeoff` ikonu + *"Görevlerime git"* butonu).
- **Üst sağ:** Arama kutusu, bildirim zili, tema butonu ve profil yuvarlağı.
- **Orta üst sol:** *"Merhaba [ad]!"* + *"Bugün harika işler başarabilirsin."* + `Caveat` fontuyla *"Planla. Paylaş. Başar!"*; hemen altında **Toplam Puan** kartı (toplam puan, *"bu hafta +X"*, ilerleme çubuğu, sağda seviye halkası).
- **Orta üst sağ:** Büyük yapboz (`puzzle-hero`: 3x3 SVG yapboz; üzerinde ikon/yazı/resim/laptop/kupa yoktur, yalnızca vurgu renklerinde parlayan parçalar ve üst ortada yerinden çıkıp yavaşça süzülen parça bulunur).
- **Orta — "Çalışma Alanların":** 3 çalışma alanı kartı + kesik çizgili *"Yeni Çalışma Alanı Oluştur"* kartı. Her kartın üstü kategori renklerinde yapboz kapağıdır (üye sayısına göre en fazla 8 parçaya bölünür; her üyenin parçası kendi tamamlama oranına göre kendi imza rengiyle dolar) ve üzerinde beyaz yuvarlak içinde kategori ikonu bulunur; altında alan adı, *"X üye • Y görev"*, parçalı ilerleme çubuğu + yüzde ve üye baş harf yuvarlakları yer alır.
- **Alt sol:** Takvim kartı (ay görünümü + bugünün görevleri).
- **Alt orta:** Son Etkinlikler kartı (`tasks` tablosundaki `created_at` ve `completed_at`'ten üretilir).
- **Sağ sütun:** *"Unutma!"* yapışkan not kartı (teslim tarihi en yakın görev), **Başarıların** kartı (4 altıgen rozet: İlk Görev, 10 Görev, Zor Görev Ustası, Havuz Kahramanı; kazanılmayanlar soluk), maskot (`public/img/maskot.png` varsa, konuşma balonu *"Harika gidiyorsun!"*) ve motivasyon sözü kartı (mor-gece gradyanı + CSS/SVG basit dağ silüeti).
- **EN ALT — "Topluluk" satırı (HOCA KRİTERİ, zorunlu):** 3 kart yan yana:
  1. **Son Duyurular:** Son 3 duyuru başlığı (`/duyurular/:slug` linkleri).
  2. **Galeriden:** Son 4 küçük resim (`/galeri` linki).
  3. **Son Sorular:** Son 3 soru (`/sorular` / `/sorular/:slug` linkleri).
  Veri yoksa ilgili kartın içinde `.sb-empty` ile boş durum mesajı gösterilir.
- Dar ekranda tüm sütunlar alt alta dizilir.

### 2. Ziyaretçi açılış sayfası (giriş yapmamış kişi için `/`)
- Solda kısa tanıtım (*"Ortak işleri adil paylaşın"*) + **Giriş Yap** / **Kayıt Ol** butonları, sağda büyük yapboz (`puzzle-hero`).
- Altında dashboard ile aynı zorunlu **"Topluluk"** satırı (*Son Duyurular*, *Galeriden*, *Son Sorular*).

### 3. Diğer sayfalar
- **Ortak çerçeve:** Giriş ve kayıt hariç bütün sayfalar aynı çerçeveyi (`sidebar` + `topbar` + `footer`) kullanır; yalnızca orta içerik değişir. Her sayfanın ayrıntısı ilgili günün görevinde uygulanır ve her yeni sayfa bu kurallara uyar.
- **Giriş ve kayıt sayfaları:** Yan menü yoktur; ortada tek cam kart (`.sb-card`), arka planda hafif yapboz dekoru ve en altta zorunlu **footer** bulunur.
- **Genel şablonlar:** Liste sayfaları cam kart ızgarasıdır; detay sayfaları üstte başlık kartı + altta içerik düzenindedir; formlar tek cam kart içindedir.
- **Çalışma alanı detayı:** Üstte büyük yapboz kapağı, altında görevler **3 sütun** (*Atandı* / *Devam Ediyor* / *Tamamlandı*), yanda üyeler ve puan sıralaması yer alır; yetkisi olmayan işlemlerin butonları gizlenir (yetki kontrolü sunucudadır).
- **Galeri:** Küçük resimler cam kart ızgarasında gösterilir. Görsele tıklayınca **tam ekran** görüntüleyici açılır; **önceki/sonraki butonları** ve klavyedeki **sol/sağ ok** tuşları ile gezilir, **Esc** ile kapanır (`public/js/gallery.js`).
- **Duyuru ve SSS:** Duyurular kart listesi ve slug'lı detay sayfasıdır; içerik düz metindir ve satır sonları korunur (`white-space: pre-line`). SSS açılır-kapanır akordeon (Bootstrap collapse) yapısındadır.
- **Soru-Cevap:** Soru listesi, slug'lı soru detayı ve cevaplar; giriş yapmamış ziyaretçiye *"Cevap yazmak için giriş yap"* yönlendirmesi gösterilir.
- **Admin paneli:** Üstte sayı kartları (kullanıcı, çalışma alanı, görev, bugünkü/toplam ziyaretçi, çevrimiçi), altta sekmeli yönetim tabloları.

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
