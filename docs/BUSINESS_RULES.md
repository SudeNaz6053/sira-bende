# BUSINESS RULES — Sıra Bende

> **Güncelleme (5 Aralık 2026, V34-V49):** Kurallar yeni kapsama göre yeniden yazıldı. Yardımcı yönetici, davet, katılım talebi, bildirim, ceza, mazeret, havuz ve puan hareket defteri kuralları geçersizdir (Aşama 2). İş kuralları controller ve model `validate` içinde, **sunucuda** uygulanır.

## 1. Yetki matrisi

**Platform seviyesi**

| İşlem | Ziyaretçi | Kullanıcı | Admin |
|---|:-:|:-:|:-:|
| Ana sayfa, duyuru, galeri, SSS, soru-cevap okuma, site haritası | ✓ | ✓ | ✓ |
| Kayıt ve giriş | ✓ | — | — |
| Profil, şifre değiştirme | — | ✓ | ✓ |
| Soru sorma ve cevap yazma | — | ✓ | ✓ |
| Kendi soru ve cevabını silme | — | ✓ | ✓ |
| Başkasının soru/cevabını silme (moderasyon) | — | — | ✓ |
| Duyuru, galeri ve SSS yönetimi | — | — | ✓ |
| Kullanıcıyı aktif/pasif yapma | — | — | ✓ (kendisi hariç) |
| İstatistik ve çevrimiçi listesi | — | — | ✓ |
| Çalışma alanı oluşturma | — | ✓ | ✓ |

**Çalışma alanı seviyesi** (K = Kurucu, Y = Yönetici, Ü = Üye)

| İşlem | K | Y | Ü |
|---|:-:|:-:|:-:|
| Alanı, üyeleri, görevleri ve sıralamayı görüntüleme | ✓ | ✓ | ✓ |
| E-postayla üye ekleme | ✓ | ✓ | — |
| Üye rolünü değiştirme (`yonetici` ↔ `uye`) | ✓ | — | — |
| Görev oluşturma, düzenleme ve silme | ✓ | ✓ | — |
| Görevi bir üyeye atama veya havuza bırakma | ✓ | ✓ | — |
| Kendine atanan görevin durumunu **ileri** alma (`Başla` / `Tamamla`) | ✓ (yalnızca kendi görevi) | ✓ (yalnızca kendi görevi) | ✓ (yalnızca kendi görevi) |
| Atanmış görevin durumunu **geri** alma (hatalı işaretlemeyi düzeltme) | ✓ | ✓ | ✓ (yalnızca kendi görevi) |

- Admin, çalışma alanlarını **kullanıcı olarak** kullanır; üye değilse göremez (404). Admin için özel çalışma alanı moderasyonu yoktur.
- Üye olmayan kişi çalışma alanına erişirse **404**, yetkisi yetmeyen üye **403** alır (G8).
- Alan başına tek `kurucu` vardır; kurucu oluşturan kişidir ve rolü değiştirilemez.

## 2. Görev kuralları

**Durumlar:** `atandi`, `devam_ediyor`, `tamamlandi`. Geçiş kuralları:

| Yön | Geçiş | Kim yapabilir |
|---|---|---|
| İleri (`Başla`) | `atandi` → `devam_ediyor` | **Sadece görevin atandığı kişi** |
| İleri (`Tamamla`) | `devam_ediyor` → `tamamlandi` | **Sadece görevin atandığı kişi** |
| Geri (`Geri Al`) | `tamamlandi` → `devam_ediyor` (`completed_at = NULL`) | Görevin atandığı kişi **ve** kurucu / yönetici |
| Geri (`Geri Al`) | `devam_ediyor` → `atandi` | Görevin atandığı kişi **ve** kurucu / yönetici |

- **Adil puan kuralı:** Puan sadece işi yapan kişinin kendi işaretlemesiyle kazanılır. Kurucu veya yönetici, başkasına atanmış bir görevi ileri alamaz (arayüzde ileri butonu görünmez, sunucuda **403** döner); yalnızca hatalı işaretlemeleri düzeltmek amacıyla durumu geri alabilir.
- **Havuzdaki (atanmamış) görevler:** `assigned_to IS NULL` olan görevlerde ileri veya geri durum butonu bulunmaz ve durumları doğrudan değiştirilemez (sunucuda **403**).
- **Durum body'den gelmez.** Rota `req.body.status` alanını okumaz; sunucu mevcut duruma ve yön (`ileri` / `geri`) bilgisine bakarak bir sonraki adımı belirler. Adım atlama (örn. `atandi → tamamlandi`) yoktur.
- **Atama:** Görev, çalışma alanının üyesi olan birine atanır (dropdown yalnızca alanın üyelerini listeler; sunucu da doğrular). Görev oluşturulurken atama zorunludur.
- **Son tarih:** Zorunlu. Yeni görevde geçmiş tarih olamaz. Düzenlemede, görev zaten gecikmişse geçmiş tarih korunabilir.
- **Gecikti:** Saklanmaz. `status != 'tamamlandi'` ve `due_date < şimdi` ise sayfada "Gecikti" etiketi gösterilir (V43).
- **Tamamlanma:** Tamamlanınca `completed_at` yazılır. Geç tamamlanan görev de puan verir.
- **Kişi silinir/pasifleşirse** görevde atanan kişi `SET NULL` olur; görev "atanmamış" görünür ve kurucu/yönetici yeniden atar. Kullanıcı normalde pasifleştirilir, silinmez.
- **Alanlar:** başlık 2-150 karakter, açıklama en fazla 5000, zorluk enum (`kolay`, `orta`, `zor`, `cok_zor`).

## 3. Puan kuralları

- Puan **hesaplanır, saklanmaz** (V43): `status = 'tamamlandi'` görevler `assigned_to` ve `workspace_id` bazında toplanır.
- Zorluk puanı: Kolay 5, Orta 10, Zor 20, Çok Zor 30.
- Sıralama yalnızca o çalışma alanının üyeleri arasındadır, en yüksek puan başta; eşitlikte ad sırası.
- Alanlar arasında ortak sıralama yoktur. Profilde alan bazlı puan özeti ve toplam gösterilir.
- Ceza, mazeret ve bonus yoktur (Aşama 2).

## 4. Üyelik kuralları

- Üye ekleme e-posta ile yapılır; e-posta kayıtlı ve aktif bir kullanıcıya ait olmalıdır. Aksi halde anlaşılır hata ("Bu e-posta ile kayıtlı kullanıcı bulunamadı."). *Not (G7):* bu mesaj kayıtlı e-postaları ortaya çıkarabilir; yalnızca kurucu ve yönetici görür, kabul edilmiş bir risktir.
- Aynı kullanıcı aynı alana iki kez eklenemez (`UNIQUE(user_id, workspace_id)`; 409/uyarı mesajı).
- Yeni üye `uye` olur. Rol değiştirme yalnızca kurucuya aittir; kurucunun kendi rolü değiştirilemez.
- Üye çıkarma ve ayrılma Aşama 2'dedir.

## 5. İçerik kuralları

- **Duyuru:** yalnızca admin; başlık 2-150, içerik düz metin en fazla 5000; slug ilk başlıktan üretilir ve sabit kalır; `is_published = false` ise yalnızca admin panelinde görünür.
- **Galeri:** yalnızca admin yükler; jpg/png/webp, en fazla 5 MB; magic bytes kontrolü zorunlu.
- **SSS:** yalnızca admin; pasif kayıt ana sayfada görünmez; `sort_order` küçükten büyüğe.
- **Soru:** giriş yapmış kullanıcı; başlık 2-150, içerik en fazla 5000, slug üretilir. Soruyu yalnızca sahibi siler (admin moderasyon olarak siler); soru silinince cevapları da silinir.
- **Cevap:** giriş yapmış kullanıcı; içerik 1-5000. Cevabı yalnızca sahibi siler (admin moderasyon olarak siler).

## 6. Hesap kuralları

- Kayıt: ad, soyad (1-50), geçerli ve benzersiz e-posta, parola 8-64 karakter (en az bir harf ve rakam). Yeni kullanıcı rolü `user`'dır.
- Admin hesabı seed ile oluşur (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- Pasif kullanıcı giriş yapamaz ve açık oturumu düşer. Admin kendini pasifleştiremez.
- Şifre değiştirmek için mevcut şifre gerekir.
- Profilde e-posta değişimi ve hesap silme Aşama 2'dedir.

## 7. Sayaç kuralları

- **Ziyaretçi sayacı:** Aynı `visitor_id` aynı gün bir kez sayılır. Toplam = farklı `visitor_id` sayısı; bugün = bugünün satırları.
- **Çevrimiçi:** Son 5 dakikada `last_seen_at` güncellenmiş kayıtlar. `user_id` doluysa üye, boşsa misafir. Giriş yapıp çıkan aynı tarayıcı tek `visitor_id`'dir.
- Statik dosya ve yükleme istekleri sayaçları etkilemez.
