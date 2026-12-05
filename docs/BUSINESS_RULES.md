# BUSINESS RULES — Sıra Bende

İş kuralları `server/services` içinde uygulanır. Bütün kontroller backend'de yapılır.

## 1. Yetki matrisi (çalışma alanı)

Sütunlar: **K** = Kurucu (`workspaces.owner_id`), **Y** = Yönetici, **YY** = Yardımcı Yönetici (yalnızca ilgili `permissions` anahtarı `true` ise), **Ü** = Üye.

| İşlem | K | Y | YY | Ü |
|---|---|---|---|---|
| Çalışma alanını görüntüleme | ✓ | ✓ | ✓ | ✓ |
| Çalışma alanını düzenleme (ad, açıklama, kapak) | ✓ | ✓ | — | — |
| Arşivleme ve silme | ✓ | — | — | — |
| Sahiplik devri | ✓ | — | — | — |
| Yönetici atama veya yöneticiyi düşürme | ✓ | — | — | — |
| Yardımcı yönetici atama ve yetkilerini düzenleme | ✓ | ✓ | — | — |
| Davet kodu veya bağlantısı oluşturma ve iptal etme | ✓ | ✓ | manage_members | — |
| Katılım talebini onaylama veya reddetme | ✓ | ✓ | manage_members | — |
| Üye çıkarma (yalnızca kendinden düşük roldekileri) | ✓ | ✓ | manage_members | — |
| Görev oluşturma, düzenleme, atama ve iptal | ✓ | ✓ | manage_tasks | — |
| Görev havuzundan görev alma | ✓ | ✓ | ✓ | ✓ |
| Kendine atanan görevi kabul etme, reddetme ve ilerletme | ✓ | ✓ | ✓ | ✓ |
| Yorum yazma; kendi yorumunu düzenleme ve silme | ✓ | ✓ | ✓ | ✓ |
| Başkasının yorumunu silme (moderasyon) | ✓ | ✓ | manage_content | — |
| Çalışma alanı duyurusu oluşturma, düzenleme ve silme | ✓ | ✓ | manage_content | — |
| Galeriye görsel yükleme; kendi görselini silme | ✓ | ✓ | ✓ | ✓ |
| Başkasının görselini silme | ✓ | ✓ | manage_content | — |
| Soru sorma ve cevap verme | ✓ | ✓ | ✓ | ✓ |
| Kabul edilen cevabı işaretleme | soru sahibi + ✓ | ✓ | manage_content | soru sahibiyse |
| Mazeret inceleme | ✓ | ✓ | review_excuses | — |
| Puan sıralamasını görme | ✓ | ✓ | ✓ | ✓ |
| Üyelikten ayrılma | sahiplik devri olmadan ✗ | ✓ | ✓ | ✓ |

- **Admin'in çalışma alanlarına erişimi:** Sistem Yöneticisi, moderasyon amacıyla çalışma alanlarını ve içeriklerini görebilir; uygunsuz içeriği silebilir, çalışma alanını pasifleştirebilir. Görev atama veya puan işlemi yapamaz.
- **Arşivlenmiş çalışma alanı:** Salt okunurdur. Yeni görev, duyuru veya yükleme yapılamaz ve zamanlanmış iş bu alanı atlar.

## 2. Görev durum makinesi

| Mevcut durum | Geçebileceği durumlar | Kim yapar |
|---|---|---|
| `atandi` (atanmış kişisi var) | `kabul_edildi` | atanan kişi |
| `atandi` (atanmış kişisi var) | ret → `atandi` + atanan kişi boşaltılır | atanan kişi (gerekçe zorunlu) |
| `atandi` (havuz, atanmış kişisi yok) | `kabul_edildi` (üstlenme) | herhangi bir üye |
| `kabul_edildi` | `devam_ediyor`, `tamamlandi` | atanan kişi |
| `devam_ediyor` | `tamamlandi` | atanan kişi |
| `gecikti` | `devam_ediyor`, `tamamlandi` | atanan kişi |
| `atandi`, `kabul_edildi`, `devam_ediyor` | `gecikti` | sistem (zamanlanmış iş) |
| `tamamlandi` ve `iptal` dışındaki her durum | `iptal` | yönetici veya yetkili kişi |

`tamamlandi` ve `iptal` son durumlardır; bu durumlardan çıkılmaz.

**Ek kurallar:**
- Havuz görevi: `assignment_type = havuz`, `status = atandi`, `assigned_to_user_id = NULL`. Arayüzde "Havuzda" olarak gösterilir.
- Doğrudan atanan görev reddedilirse `assigned_to_user_id` NULL yapılır, `rejection_reason` doldurulur, görevi oluşturan kişiye bildirim gider ve işlem geçmişine kayıt düşülür. Yönetici görevi yeniden atar veya havuza taşır.
- Kabul edilince `accepted_at`, tamamlanınca `completed_at` yazılır.
- Tarih değişikliği ve yeniden atama işlem geçmişine kaydedilir ve ilgili kişiye bildirim gider.
- Yeni görev oluşturulurken `due_date` geçmiş bir tarih olamaz. `start_date` girilmişse `due_date` ondan önce olamaz.

## 3. Puan ve ceza kuralları

- **Tamamlama:** Görev `tamamlandi` olunca atanan kişiye `type = tamamlama` kaydı yazılır (Kolay +5, Orta +10, Zor +20, Çok Zor +30).
- **Geç tamamlama:** Ceza kesilmiş olsa bile normal tamamlama puanı verilir. Ceza silinmez. Görev, `completed_at > due_date` olduğu için arayüzde "geç tamamlandı" olarak gösterilir.
- **Gecikme cezası:** Zamanlanmış iş uygular (-5 / -10 / -20 / -30). Ceza yalnızca atanmış kişisi olan ve `atandi`, `kabul_edildi` veya `devam_ediyor` durumundaki görevlere uygulanır. Hiç kabul edilmemiş ama reddedilmemiş doğrudan görev **kabul edilmiş sayılır** ve ceza alır.
- **Havuzda kalan görev:** Gecikirse kimseye ceza kesilmez.
- **Tekrar ceza yok:** `UNIQUE(task_id, user_id, type)` kuralı aynı gecikme için ikinci cezayı engeller.
- **Mazeret:**
  - Her ceza için yalnızca bir mazeret bildirilebilir (`penalty_excuses.point_transaction_id` UK).
  - Kabul edilirse aynı transaction içinde `type = ceza_iptali` ve `points = +ceza` olan ters bir kayıt yazılır; `reverses_transaction_id` cezayı gösterir.
  - Reddedilirse puan değişmez.
  - İki durumda da kullanıcıya bildirim gider.
- **İptal edilen görev:** Tamamlama puanı verilmez. Daha önce kesilmiş ceza otomatik geri alınmaz; mazeret yolu kullanılır.
- **Sıralama:** `SUM(points)`, `workspace_id` ve `user_id` bazında hesaplanır. Çalışma alanından ayrılan üyenin kayıtları silinmez ama sıralamada gösterilmez.
- **Zamanında tamamlama bonusu:** Aşama 1'de yok.

## 4. Üyelik kuralları

- **Davet kodu ile katılım:** Kod geçerli olmalıdır: iptal edilmemiş, süresi dolmamış ve `used_count < max_uses`. Katılım olunca `used_count` artırılır. Üye zaten üyeyse 409 döner.
- **Katılım talebi:** Kullanıcı slug veya davet sayfası üzerinden talep gönderir. Aynı çalışma alanına aynı anda tek bekleyen talebi olabilir. Onaylanınca üyelik açılır; iki durumda da bildirim gider.
- **Yeni üyenin rolü** her zaman `uye`'dir.
- **Sahiplik devri:** Yalnızca mevcut bir üyeye yapılabilir. Transaction içinde `owner_id` değişir, yeni sahibin rolü `yonetici` olur. Eski sahip `yonetici` olarak kalır.
- **Kurucunun ayrılması:** `owner_id` kendisi olduğu sürece ayrılamaz (409).
- **Hesap silme:** Aktif bir çalışma alanının sahibi olan kullanıcı hesabını silemez (409).

## 5. Bildirim tetikleyicileri

| Olay | Alıcı |
|---|---|
| Görev atandı | atanan kişi |
| Görev reddedildi | görevi oluşturan kişi |
| Göreve yorum yazıldı | atanan kişi ve görevi oluşturan kişi (yorumu yazan hariç) |
| Teslim tarihine 24 saatten az kaldı | atanan kişi (görev başına bir kez) |
| Görev gecikti ve ceza uygulandı | atanan kişi |
| Mazeret gönderildi | mazereti inceleyebilecek kişiler |
| Mazeret sonuçlandı | mazereti gönderen kişi |
| Katılım talebi geldi | yönetici ve yetkili kişiler |
| Katılım talebi onaylandı veya reddedildi | talep sahibi |
| Yeni çalışma alanı duyurusu | alan üyeleri (yayınlayan hariç) |
| Rol değişti veya üyelikten çıkarıldı | ilgili üye |
| Sahiplik devredildi | yeni sahip |
| Sorusuna cevap geldi | soru sahibi |
