# DATABASE — Sıra Bende

> **Güncelleme (5 Aralık 2026, V34-V49; 7 Aralık 2026, V50-V54, Gün 3; 13 Aralık 2026, Gün 6 & Gün 9):** Şema 20 tablodan **11 tabloya** indi ve Gün 1'de 11 model ile tablolar oluşturuldu. Gün 3'te `workspaces.category` ile `tasks.completed_at` (ve isteğe bağlı `due_date`), Gün 6'da `users.avatar` ve `gallery_images.description`, Gün 9'da ise Görev Havuzu üstlenme zamanı için `tasks.claimed_at` eklendi; puan ve seviye hesabı `server/utils/points.js` içinde merkezileştirildi.

- MySQL veritabanı adı `sira_bende`, karakter seti `utf8mb4` (collation `utf8mb4_unicode_ci`).
- **Tablolar migration ile değil, modellerden `sequelize.sync({ alter: true })` ile oluşturulur (V37).** Bu komut sunucu açılışında **çalışmaz**; ayrı komutla çalışır: `npm run db:sync` (`server/scripts/sync.js`).
- Demo veri: `npm run db:seed` (`server/scripts/seed.js`), `bulkCreate` ile. Şifreler `bcryptjs` ile elle hash'lenip yazılır (`bulkCreate` model kancalarını çalıştırmaz). Parolalar koda düz metin yazılmaz, `.env`'den okunur (`ADMIN_PASSWORD`, `DEMO_USER_PASSWORD`; V49).
- Tablo ve sütunlar snake_case; her modelde `tableName` açıkça yazılır, `underscored: true` kullanılır. JS tarafı camelCase'tir (`firstName` ↔ `first_name`).
- Her tabloda `AUTO_INCREMENT` `id` ve `created_at`/`updated_at` (Sequelize timestamps) vardır. **`paranoid`/`deleted_at` yoktur (V44).**
- **Doğrulama modelin içindedir (`validate`)**: e-posta biçimi, uzunluklar, enum değerleri. `express-validator` istek düzeyinde, `validate` ise model düzeyinde ikinci katman olarak çalışır.
- Zaman dilimi `Europe/Istanbul`; Sequelize `timezone: '+03:00'` (V23).

## ⚠ `sync({ alter: true })` uyarıları
1. `alter: true` her çalışmada tabloyu modele göre `ALTER` eder. Sütun tipi daralırsa veri kesilebilir veya kaybolabilir.
2. MySQL'de UNIQUE indeks tanımlı alanlarda bu komut tekrarlandıkça **yinelenen indeksler** üretebilir (MySQL en fazla 64 indeks kabul eder). Belirtisi: `Too many keys specified` hatası. Çözüm geliştirme veritabanını silip yeniden oluşturmaktır (onayla).
3. Üretim verisinde kullanılmaz. Sunumdan önce son bir kez temiz veritabanıyla `db:sync` + `db:seed` denenir.
4. `sync` komutu veritabanı değiştirdiği için çalıştırılmadan önce kullanıcı onayı alınır (`AGENTS.md` §5 madde 11).

## Tablolar

Kısaltmalar: PK birincil anahtar, FK yabancı anahtar, UK benzersiz, N boş olabilir.

### users
id PK · first_name (1-50) · last_name (1-50) · email UK (küçük harf, geçerli e-posta) · password_hash · role ENUM(`user`,`admin`) varsayılan `user` · avatar VARCHAR(255) N (dosya adı) · is_active BOOL varsayılan true · created_at · updated_at

### workspaces
id PK · name (2-100) · slug UK · description TEXT N · category ENUM(`ev`,`proje`,`ders`,`seyahat`,`spor`,`diger`) varsayılan `diger` · created_at · updated_at

### workspace_members
id PK · user_id FK→users · workspace_id FK→workspaces · role ENUM(`kurucu`,`yonetici`,`uye`) · created_at · updated_at
UNIQUE(user_id, workspace_id). Çalışma alanını oluşturan kişi `kurucu` üye olur (V42). Alan başına tek `kurucu` olur (serviste kontrol edilir).

### tasks
id PK · workspace_id FK→workspaces · created_by FK→users N · assigned_to FK→users N · title (2-150) · description TEXT N · difficulty ENUM(`kolay`,`orta`,`zor`,`cok_zor`) · status ENUM(`atandi`,`devam_ediyor`,`tamamlandi`) varsayılan `atandi` · due_date DATETIME N · claimed_at DATETIME N · completed_at DATETIME N · created_at · updated_at
İndeksler: (workspace_id, status), (assigned_to).
**"Gecikti" bir sütun değildir:** `status != 'tamamlandi'` ve `due_date < şimdi` ise sayfada "Gecikti" etiketi gösterilir (V43).

### announcements
id PK · user_id FK→users (yazan admin) · title (2-150) · slug UK · content TEXT · image N · is_published BOOL varsayılan true · created_at · updated_at

### gallery_images
id PK · user_id FK→users (yükleyen admin) · title (en fazla 100) N · description (en fazla 300) N · image_path (`/uploads/gallery/<uuid>.ext`) · created_at · updated_at

### faqs
id PK · question (2-255) · answer TEXT · sort_order INT varsayılan 0 · is_active BOOL varsayılan true · created_at · updated_at

### questions
id PK · user_id FK→users · title (2-150) · slug UK · content TEXT · created_at · updated_at

### answers
id PK · question_id FK→questions · user_id FK→users · content TEXT · created_at · updated_at

### user_sessions (çevrimiçi takibi, V45)
id PK · visitor_id UK · user_id FK→users N (NULL = misafir) · last_seen_at DATETIME · created_at · updated_at
İndeks: (last_seen_at). Ziyaretçi başına tek satır; her sayfa isteğinde `last_seen_at` güncellenir. Bu tablo `express-session`'ın oturum deposu **değildir** (session `MemoryStore`'dadır).

### visitor_logs (ziyaretçi sayacı)
id PK · visitor_id · visit_date DATE · created_at · updated_at
UNIQUE(visitor_id, visit_date). Aynı ziyaretçi günde bir kez sayılır (V2). Bugünkü ziyaretçi = bugünün satır sayısı; toplam ziyaretçi = farklı `visitor_id` sayısı. IP adresi saklanmaz.

## Silme ve güncelleme davranışı (V41)

Bütün FK'larda `ON UPDATE CASCADE`.

| Tablo.sütun | ON DELETE |
|---|---|
| workspace_members.workspace_id → workspaces | CASCADE |
| workspace_members.user_id → users | CASCADE (varsayım) |
| tasks.workspace_id → workspaces | CASCADE |
| tasks.created_by → users | SET NULL |
| tasks.assigned_to → users | SET NULL |
| announcements.user_id → users | CASCADE |
| gallery_images.user_id → users | CASCADE |
| questions.user_id → users | CASCADE |
| answers.user_id → users | CASCADE |
| answers.question_id → questions | CASCADE |
| user_sessions.user_id → users | CASCADE (varsayım) |

Uygulama kullanıcı silmez, pasifleştirir (V44); `CASCADE` kuralları yalnızca elle yapılan silmelerde ve seed temizliğinde devreye girer.

## Association (ilişkiler)

- `User.hasMany(WorkspaceMember)`, `Workspace.hasMany(WorkspaceMember)`, `WorkspaceMember.belongsTo(User/Workspace)`; `User.belongsToMany(Workspace, { through: WorkspaceMember })`.
- `Workspace.hasMany(Task)`, `Task.belongsTo(Workspace)`.
- `Task.belongsTo(User, { as: 'creator', foreignKey: 'created_by' })`, `Task.belongsTo(User, { as: 'assignee', foreignKey: 'assigned_to' })`.
- `User.hasMany(Announcement/GalleryImage/Question/Answer)` ve ters `belongsTo`.
- `Question.hasMany(Answer)`, `Answer.belongsTo(Question)`.
- `User.hasMany(UserSession)`.
- Hepsi `server/models/index.js` içinde tanımlanır.

## Puan ve seviye hesabı (tablo yok, V43)

Zorluk puanları ve seviye kuralı tek bir merkezde (`server/utils/points.js`) tanımlıdır:
- Zorluk puanları: `kolay = 5`, `orta = 10`, `zor = 20`, `cok_zor = 30`.
- Puan **yalnızca** durumu `status = 'tamamlandi'` olan ve bir üyeye atanmış (`assigned_to IS NOT NULL`) görevlerden hesaplanır.
- Seviye veritabanında saklanmaz: `Seviye = Math.floor(puan / 300) + 1` formülüyle anlık hesaplanır.
- Çalışma alanı sıralaması ilgili alandaki tamamlanan görev puanlarının toplamıyla üretilir; alanlar arasında ortak sıralama yoktur.

## İleride eklenecek ve hesaplanan alanlar (V51, V54)

> **Tamamlananlar (Gün 3):** `workspaces.category` (`ENUM('ev', 'proje', 'ders', 'seyahat', 'spor', 'diger')`, varsayılan `'diger'`) ve `tasks.completed_at` (`DATETIME`, `NULL` olabilir) modellere eklendi.

Aşağıdaki şema eklemesi ve hesaplama kuralları ilgili günlerde uygulanacaktır:

- **`users.avatar` (Gün 6 — eklendi):** `VARCHAR(255)`, `NULL` olabilir. Profil fotoğrafının **yalnızca dosya adını** tutar (`<uuid>.jpg|png|webp`, dosya `uploads/public/avatars/` altında); boşsa arayüzde `.sb-avatar` ile baş harfler ve üye imza rengi gösterilir.
- **Görev Havuzu ve `tasks.claimed_at` (ayrı tablo yok, Gün 9 — eklendi):** `tasks` tablosunda `assigned_to` alanı `NULL` ve `status != 'tamamlandi'` olan görevler havuzdadır. Bir üye **"Sıra bende!"** butonuyla görevi üstlendiğinde yarış durumunu (race condition) engellemek için **tek atomik `UPDATE`** çalıştırılır (`SET assigned_to = :userId, status = 'atandi', claimed_at = NOW() WHERE id = :taskId AND assigned_to IS NULL AND status != 'tamamlandi' AND workspace_id IN (...)`); böylece aynı anda iki kişi aynı görevi alamaz. Görev tekrar havuza bırakılırsa `claimed_at = NULL` yapılır.
- **Üye imza rengi (tabloda tutulmaz):** 8 renklik sabit paletten (`#ff7a59`, `#2ec4b6`, `#8b7cf6`, `#ffb547`, `#5b8def`, `#4cc38a`, `#f06aa6`, `#9bd14b`) `user.id`'ye göre deterministik olarak seçilir.
- **Rozetler:** Kapsam dışı bırakıldı (`DECISIONS.md` V55).
- **Son Etkinlikler (ayrı tabloda tutulmaz — Gün 4 & Gün 9):** Görevlerin `created_at` (yeni görev eklendi), `claimed_at` (havuzdan görev alındı) ve `completed_at` (görev tamamlandı) alanlarından türetilir.

## Seed (demo verisi) — her gün genişler (V47)

- **Admin:** `ADMIN_EMAIL` / `ADMIN_PASSWORD` (`.env`).
- **Kullanıcılar:** 5 demo kullanıcı (parola koda yazılmaz, `.env` içindeki `DEMO_USER_PASSWORD`'dan okunur; V49).
- **Çalışma alanları:** 2-3 adet, aynı kişinin farklı alanlarda farklı rolü; her durumdan ve zorluktan görevler, süresi geçmiş en az bir görev.
- **İçerik:** duyurular (biri yayınlanmamış), galeri kayıtları, SSS (biri pasif), sorular ve cevaplar.
- **Sayaç:** son 14 güne yayılmış `visitor_logs` kayıtları (admin istatistikleri için) ve birkaç güncel `user_sessions` satırı.
- Her gün o günün özelliği için veri eklenir; seed yeniden çalıştırılabilir olmalıdır (önce ilgili tablolar boşaltılır, onayla).

## ER diyagramı

```mermaid
erDiagram
    USERS { int id PK
        string first_name
        string last_name
        string email UK
        string password_hash
        enum role
        boolean is_active }
    WORKSPACES { int id PK
        string name
        string slug UK
        text description
        enum category }
    WORKSPACE_MEMBERS { int id PK
        int user_id FK
        int workspace_id FK
        enum role }
    TASKS { int id PK
        int workspace_id FK
        int created_by FK
        int assigned_to FK
        string title
        text description
        enum difficulty
        enum status
        datetime due_date
        datetime claimed_at
        datetime completed_at }
    ANNOUNCEMENTS { int id PK
        int user_id FK
        string title
        string slug UK
        text content
        string image
        boolean is_published }
    GALLERY_IMAGES { int id PK
        int user_id FK
        string title
        string image_path }
    FAQS { int id PK
        string question
        text answer
        int sort_order
        boolean is_active }
    QUESTIONS { int id PK
        int user_id FK
        string title
        string slug UK
        text content }
    ANSWERS { int id PK
        int question_id FK
        int user_id FK
        text content }
    USER_SESSIONS { int id PK
        string visitor_id UK
        int user_id FK
        datetime last_seen_at }
    VISITOR_LOGS { int id PK
        string visitor_id
        date visit_date }

    USERS ||--o{ WORKSPACE_MEMBERS : joins
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : has
    WORKSPACES ||--o{ TASKS : contains
    USERS |o--o{ TASKS : creates
    USERS |o--o{ TASKS : assigned_to
    USERS ||--o{ ANNOUNCEMENTS : writes
    USERS ||--o{ GALLERY_IMAGES : uploads
    USERS ||--o{ QUESTIONS : asks
    QUESTIONS ||--o{ ANSWERS : receives
    USERS ||--o{ ANSWERS : writes
    USERS |o--o{ USER_SESSIONS : has
```
