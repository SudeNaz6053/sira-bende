# DATABASE — Sıra Bende

- MySQL veritabanı adı `sira_bende`, karakter seti `utf8mb4` (collation `utf8mb4_turkish_ci` veya `utf8mb4_unicode_ci`).
- Bütün tablolar Sequelize migration ile oluşturulur; `sync()` kullanılmaz.
- Tablo ve sütunlar snake_case'tir. Modellerde `tableName` açıkça yazılır ve `underscored: true` kullanılır.
- `paranoid: true` (soft delete) kullanılan tablolar: `users`, `workspaces`, `tasks`, `task_comments`.
- **Durum:** İlk ER taslağı kullanıcı tarafından hazırlandı ve sohbette revize edildi. Aşağıdaki şema, revize edilmiş **kesin taslaktır**. Henüz migration yazılmadı.

## 1. İlk taslağa göre yapılan değişiklikler

1. **Tekrar ceza engeli:** `point_transactions` tablosuna `type` alanı ve `UNIQUE(task_id, user_id, type)` kuralı eklendi.
2. **Kabul zamanı:** Gecikme cezası kabul edilen göreve uygulandığı için `tasks` tablosuna `accepted_at` eklendi.
3. **Mükerrer üyelik engeli:** `workspace_members` tablosuna `UNIQUE(user_id, workspace_id)` eklendi.
4. **Eksik tablolar:** `faqs` ve `platform_settings` eklendi.
5. **Boş bırakılabilen alanlar:** `announcements.workspace_id` ve `gallery_images.workspace_id` NULL olabilir. NULL ise kayıt platform duyurusu veya genel galeri sayılır.
6. **Benzersiz slug:** `announcements.slug` UNIQUE yapıldı; `questions` tablosuna `slug` eklendi.
7. **Ziyaretçi sayacı:** `visitor_logs` tablosuna `visit_date` ve `UNIQUE(visitor_id, visit_date)` eklendi.
8. **Oturumlar:** `user_sessions.user_id` NULL olabilir (misafir). Tabloya `visitor_id`, `token_id` (JWT jti) ve `revoked_at` eklendi.
9. **Sahiplik:** `founder_id` yerine `owner_id` kullanılıyor ve sahipliğin tek doğru kaynağı bu alan. Kurucu için `workspace_members` tablosunda ayrıca "kurucu" rolü tutulmaz; kurucunun üyelik satırındaki rol `yonetici` olur.
10. **Yardımcı yönetici yetkileri:** `workspace_members` tablosuna `permissions` (JSON) eklendi.
11. **Arşivleme ve silme:** `workspaces` tablosuna `archived_at` eklendi; soft delete için `deleted_at` alanları eklendi.
12. **Diğer eklemeler:**
    - `penalty_excuses`: `reviewed_at`, `review_note`, UNIQUE `point_transaction_id`.
    - `join_requests`: `reviewed_by`, `reviewed_at`.
    - `workspace_invitations`: `max_uses`, `used_count`, `revoked_at`.
    - `task_attachments`: dosya meta verileri.
    - `notifications`: `link`, `workspace_id`.
    - `answers`: `is_accepted`.
    - `point_transactions`: `reverses_transaction_id`, `created_by`.
    - `tasks`: `rejection_reason`.

## 2. Tablolar

Kısaltmalar: PK birincil anahtar, FK yabancı anahtar, UK benzersiz, N boş olabilir.

### users
id PK · first_name · last_name · email UK · password_hash · profile_photo N · platform_role ENUM(`user`,`admin`) varsayılan `user` · is_active BOOL varsayılan true · created_at · updated_at · deleted_at N

### workspaces
id PK · owner_id FK→users · name · type ENUM(`ev`,`universite_projesi`,`ekip`,`etkinlik`,`diger`) · description TEXT N · cover_image N · slug UK · archived_at N · created_at · updated_at · deleted_at N

### workspace_members
id PK · user_id FK→users · workspace_id FK→workspaces · role ENUM(`yonetici`,`yardimci_yonetici`,`uye`) · permissions JSON N · joined_at · updated_at
UNIQUE(user_id, workspace_id)
`permissions` anahtarları: `manage_tasks`, `manage_members`, `manage_content`, `review_excuses` (boolean)

### workspace_invitations
id PK · workspace_id FK · created_by FK→users · invite_code UK · max_uses INT N (NULL = sınırsız) · used_count INT varsayılan 0 · expires_at N · revoked_at N · created_at

### join_requests
id PK · user_id FK · workspace_id FK · status ENUM(`beklemede`,`onaylandi`,`reddedildi`) · reviewed_by FK→users N · reviewed_at N · created_at · updated_at
Aynı kullanıcının aynı çalışma alanına birden fazla bekleyen talebi olamaz. MySQL'de koşullu benzersizlik olmadığı için bu kontrol serviste yapılır.

### tasks
id PK · workspace_id FK · created_by FK→users · assigned_to_user_id FK→users N · title · description TEXT N · assignment_type ENUM(`dogrudan`,`havuz`) · priority ENUM(`dusuk`,`orta`,`yuksek`) · difficulty ENUM(`kolay`,`orta`,`zor`,`cok_zor`) · status ENUM(`atandi`,`kabul_edildi`,`devam_ediyor`,`tamamlandi`,`gecikti`,`iptal`) · start_date N · due_date · accepted_at N · completed_at N · rejection_reason TEXT N · due_soon_notified_at N · created_at · updated_at · deleted_at N
İndeksler: (workspace_id, status), (assigned_to_user_id), (due_date)

### task_comments
id PK · task_id FK · user_id FK · content TEXT · created_at · updated_at · deleted_at N

### task_attachments
id PK · task_id FK · uploaded_by FK→users · file_path · original_name · mime_type · size_bytes · created_at

### task_activities
id PK · task_id FK · user_id FK N (NULL = sistem) · action (`olusturuldu`, `atandi`, `kabul_edildi`, `reddedildi`, `durum_degisti`, `tarih_degisti`, `tamamlandi`, `ceza_uygulandi`, `iptal_edildi`, ...) · details JSON N · created_at

### point_transactions
id PK · user_id FK · workspace_id FK · task_id FK N · type ENUM(`tamamlama`,`gecikme_cezasi`,`ceza_iptali`,`manuel`) · points INT (pozitif veya negatif) · reason · reverses_transaction_id FK→point_transactions N · created_by FK→users N (NULL = sistem) · created_at
UNIQUE(task_id, user_id, type). Kayıtlar güncellenmez ve silinmez.

### penalty_excuses
id PK · point_transaction_id FK UK · user_id FK · explanation TEXT · status ENUM(`beklemede`,`kabul`,`red`) · reviewed_by FK→users N · review_note TEXT N · reviewed_at N · created_at · updated_at

### announcements
id PK · workspace_id FK N (NULL = platform duyurusu) · created_by FK→users · title · slug UK · content TEXT · image N · is_public BOOL · published_at N (NULL = taslak) · created_at · updated_at

### gallery_images
id PK · workspace_id FK N (NULL = genel galeri) · uploaded_by FK→users · title N · image_path · created_at

### questions
id PK · workspace_id FK · user_id FK · title · slug UK · content TEXT · created_at · updated_at

### answers
id PK · question_id FK · user_id FK · content TEXT · is_accepted BOOL varsayılan false · created_at · updated_at

### faqs
id PK · created_by FK→users · question · answer TEXT · sort_order INT · is_active BOOL · created_at · updated_at

### notifications
id PK · user_id FK · workspace_id FK N · type · content TEXT · link N · is_read BOOL varsayılan false · created_at
İndeks: (user_id, is_read)

### user_sessions
id PK · user_id FK N (NULL = misafir) · visitor_id · token_id UK N (JWT jti) · last_seen_at · expires_at · revoked_at N · created_at
İndeksler: (last_seen_at), (visitor_id)

### visitor_logs
id PK · user_id FK N · visitor_id · visit_date DATE · first_visited_at
UNIQUE(visitor_id, visit_date)

### platform_settings
id PK · setting_key UK · setting_value TEXT · updated_at

## 3. Silme davranışı (FK)

- **Soft delete ana yöntemdir.** Kullanıcı ve çalışma alanı silinince alt kayıtlar fiziksel olarak silinmez.
- **FK kuralı:** Varsayılan `ON DELETE RESTRICT`. İstisnalar:
  - Bildirimler ve oturumlar kullanıcıya `CASCADE` ile bağlıdır.
  - `assigned_to_user_id`, `reviewed_by`, `created_by` (N olan) alanları `SET NULL` kullanır.
- **Puan hareketleri hiçbir koşulda silinmez.**

## 4. Migration sırası

1. users
2. workspaces
3. workspace_members
4. workspace_invitations
5. join_requests
6. tasks
7. task_comments
8. task_attachments
9. task_activities
10. point_transactions
11. penalty_excuses
12. announcements
13. gallery_images
14. questions
15. answers
16. faqs
17. notifications
18. user_sessions
19. visitor_logs
20. platform_settings

## 5. Seeder (demo verisi)

- **Admin:** `admin@sirabende.test` (şifre `.env` veya README'de belirtilir).
- **Kullanıcılar:** 5 demo kullanıcı.
- **Çalışma alanları:** 3 adet (Ev, Bitirme Projesi, Kulüp). Roller karışık dağıtılır; aynı kişinin farklı alanlarda farklı rolleri olur.
- **Görevler:** Her durumdan en az bir görev (gecikmiş, havuzda, tamamlanmış).
- **Puan kayıtları:** Bir ceza, bir mazeret ve bir ceza iptali içerecek şekilde.
- **İçerik:** Platform duyuruları, SSS, genel galeri görselleri, Q&A örnekleri ve son 14 güne yayılmış ziyaretçi kayıtları (admin grafiği için).

## 6. Mermaid ER diyagramı (kesin taslak)

```mermaid
erDiagram
    USERS { int id PK
        string first_name
        string last_name
        string email UK
        string password_hash
        string profile_photo
        enum platform_role
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at }
    WORKSPACES { int id PK
        int owner_id FK
        string name
        enum type
        text description
        string cover_image
        string slug UK
        datetime archived_at
        datetime created_at
        datetime updated_at
        datetime deleted_at }
    WORKSPACE_MEMBERS { int id PK
        int user_id FK
        int workspace_id FK
        enum role
        json permissions
        datetime joined_at
        datetime updated_at }
    WORKSPACE_INVITATIONS { int id PK
        int workspace_id FK
        int created_by FK
        string invite_code UK
        int max_uses
        int used_count
        datetime expires_at
        datetime revoked_at
        datetime created_at }
    JOIN_REQUESTS { int id PK
        int user_id FK
        int workspace_id FK
        enum status
        int reviewed_by FK
        datetime reviewed_at
        datetime created_at }
    TASKS { int id PK
        int workspace_id FK
        int created_by FK
        int assigned_to_user_id FK
        string title
        text description
        enum assignment_type
        enum priority
        enum difficulty
        enum status
        datetime start_date
        datetime due_date
        datetime accepted_at
        datetime completed_at
        text rejection_reason
        datetime due_soon_notified_at
        datetime created_at
        datetime updated_at
        datetime deleted_at }
    TASK_COMMENTS { int id PK
        int task_id FK
        int user_id FK
        text content
        datetime created_at
        datetime updated_at
        datetime deleted_at }
    TASK_ATTACHMENTS { int id PK
        int task_id FK
        int uploaded_by FK
        string file_path
        string original_name
        string mime_type
        int size_bytes
        datetime created_at }
    TASK_ACTIVITIES { int id PK
        int task_id FK
        int user_id FK
        string action
        json details
        datetime created_at }
    POINT_TRANSACTIONS { int id PK
        int user_id FK
        int workspace_id FK
        int task_id FK
        enum type
        int points
        string reason
        int reverses_transaction_id FK
        int created_by FK
        datetime created_at }
    PENALTY_EXCUSES { int id PK
        int point_transaction_id FK
        int user_id FK
        text explanation
        enum status
        int reviewed_by FK
        text review_note
        datetime reviewed_at
        datetime created_at }
    ANNOUNCEMENTS { int id PK
        int workspace_id FK
        int created_by FK
        string title
        string slug UK
        text content
        string image
        boolean is_public
        datetime published_at
        datetime created_at
        datetime updated_at }
    GALLERY_IMAGES { int id PK
        int workspace_id FK
        int uploaded_by FK
        string title
        string image_path
        datetime created_at }
    QUESTIONS { int id PK
        int workspace_id FK
        int user_id FK
        string title
        string slug UK
        text content
        datetime created_at
        datetime updated_at }
    ANSWERS { int id PK
        int question_id FK
        int user_id FK
        text content
        boolean is_accepted
        datetime created_at
        datetime updated_at }
    FAQS { int id PK
        int created_by FK
        string question
        text answer
        int sort_order
        boolean is_active
        datetime created_at
        datetime updated_at }
    NOTIFICATIONS { int id PK
        int user_id FK
        int workspace_id FK
        string type
        text content
        string link
        boolean is_read
        datetime created_at }
    USER_SESSIONS { int id PK
        int user_id FK
        string visitor_id
        string token_id UK
        datetime last_seen_at
        datetime expires_at
        datetime revoked_at
        datetime created_at }
    VISITOR_LOGS { int id PK
        int user_id FK
        string visitor_id
        date visit_date
        datetime first_visited_at }
    PLATFORM_SETTINGS { int id PK
        string setting_key UK
        text setting_value
        datetime updated_at }

    USERS ||--o{ WORKSPACES : owns
    USERS ||--o{ WORKSPACE_MEMBERS : joins
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : has
    WORKSPACES ||--o{ WORKSPACE_INVITATIONS : has
    USERS ||--o{ WORKSPACE_INVITATIONS : creates
    USERS ||--o{ JOIN_REQUESTS : submits
    WORKSPACES ||--o{ JOIN_REQUESTS : receives
    WORKSPACES ||--o{ TASKS : contains
    USERS ||--o{ TASKS : creates
    USERS |o--o{ TASKS : assigned_to
    TASKS ||--o{ TASK_COMMENTS : has
    USERS ||--o{ TASK_COMMENTS : writes
    TASKS ||--o{ TASK_ATTACHMENTS : has
    USERS ||--o{ TASK_ATTACHMENTS : uploads
    TASKS ||--o{ TASK_ACTIVITIES : records
    USERS |o--o{ TASK_ACTIVITIES : performs
    USERS ||--o{ POINT_TRANSACTIONS : earns
    WORKSPACES ||--o{ POINT_TRANSACTIONS : records
    TASKS |o--o{ POINT_TRANSACTIONS : generates
    POINT_TRANSACTIONS |o--o| POINT_TRANSACTIONS : reverses
    POINT_TRANSACTIONS ||--o| PENALTY_EXCUSES : challenged_by
    USERS ||--o{ PENALTY_EXCUSES : submits
    USERS |o--o{ PENALTY_EXCUSES : reviews
    WORKSPACES |o--o{ ANNOUNCEMENTS : publishes
    USERS ||--o{ ANNOUNCEMENTS : writes
    WORKSPACES |o--o{ GALLERY_IMAGES : contains
    USERS ||--o{ GALLERY_IMAGES : uploads
    WORKSPACES ||--o{ QUESTIONS : contains
    USERS ||--o{ QUESTIONS : asks
    QUESTIONS ||--o{ ANSWERS : receives
    USERS ||--o{ ANSWERS : writes
    USERS ||--o{ FAQS : manages
    USERS ||--o{ NOTIFICATIONS : receives
    WORKSPACES |o--o{ NOTIFICATIONS : about
    USERS |o--o{ USER_SESSIONS : has
    USERS |o--o{ VISITOR_LOGS : optionally_identified
```
