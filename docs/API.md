# API — Sıra Bende (planlanan uçlar)

> **Durum:** Hiçbiri yazılmadı. Bu liste, Aşama 1 için planlanan sözleşmedir.

**Genel kurallar:**
- Taban adres `/api`.
- Yanıt formatı `{ success, data, message }`.
- Durum değiştiren bütün isteklerde `X-CSRF-Token` header'ı zorunludur.

**Kısaltmalar:**
- 🔓 herkese açık
- 🔐 giriş gerekli
- 👑 platform admini
- 🏠 çalışma alanı üyeliği gerekli (rol şartı parantez içinde)

## Sistem ve güvenlik
- `GET /csrf-token` 🔓
- `POST /presence/heartbeat` 🔓
- `GET /stats/public` 🔓: bugün, toplam, çevrimiçi (üye/misafir)
- `GET /files/:type/:id` 🔐🏠: özel dosya teslimi

## Kimlik
- `POST /auth/register` 🔓
- `POST /auth/login` 🔓 (rate limit uygulanır)
- `POST /auth/logout` 🔐
- `GET /auth/me` 🔐

## Profil
- `GET /users/me` 🔐 · `PUT /users/me` 🔐 (ad, soyad)
- `PUT /users/me/photo` 🔐 (multer)
- `PUT /users/me/email` 🔐 (mevcut şifre ile)
- `PUT /users/me/password` 🔐 (mevcut şifre ile; diğer oturumları iptal eder)
- `POST /users/me/deactivate` 🔐 · `DELETE /users/me` 🔐
- `GET /users/me/points` 🔐: çalışma alanı bazlı puan özeti

## Dashboard ve takvim
- `GET /dashboard` 🔐: özet kartları, çalışma alanları, yaklaşan görevler, son etkinlikler, puan özeti
- `GET /calendar?scope=mine|workspace&workspaceId=&start=&end=` 🔐

## Çalışma alanları
- `GET /workspaces` 🔐 (kullanıcının üye olduğu alanlar) · `POST /workspaces` 🔐
- `GET /workspaces/:slug` 🔐🏠
- `PUT /workspaces/:id` 🔐🏠(K, Y) · `PUT /workspaces/:id/cover` 🔐🏠(K, Y)
- `POST /workspaces/:id/archive` 🔐🏠(K) · `POST /workspaces/:id/unarchive` 🔐🏠(K) · `DELETE /workspaces/:id` 🔐🏠(K)
- `POST /workspaces/:id/transfer-ownership` 🔐🏠(K)
- `POST /workspaces/:id/leave` 🔐🏠

## Üyeler, davetler ve talepler
- `GET /workspaces/:id/members` 🔐🏠
- `PUT /workspaces/:id/members/:memberId/role` 🔐🏠(K; yardımcı yönetici için Y da yapabilir)
- `PUT /workspaces/:id/members/:memberId/permissions` 🔐🏠(K, Y)
- `DELETE /workspaces/:id/members/:memberId` 🔐🏠(K, Y, YY:manage_members)
- `GET|POST /workspaces/:id/invitations` 🔐🏠(K, Y, YY:manage_members) · `DELETE /workspaces/:id/invitations/:invId` 🔐🏠(aynı yetki)
- `GET /invitations/:code` 🔓: davet önizlemesi
- `POST /invitations/:code/accept` 🔐: davet bağlantısıyla katılma
- `POST /workspaces/join` 🔐: `{ code }` ile katılma
- `POST /workspaces/:slug/join-requests` 🔐
- `GET /workspaces/:id/join-requests` 🔐🏠(K, Y, YY:manage_members)
- `POST /workspaces/:id/join-requests/:reqId/approve|reject` 🔐🏠(aynı yetki)

## Görevler
- `GET /workspaces/:id/tasks` 🔐🏠: filtreleme frontend'de yapılır
- `GET /workspaces/:id/tasks/pool` 🔐🏠
- `POST /workspaces/:id/tasks` 🔐🏠(K, Y, YY:manage_tasks)
- `GET /tasks/:id` 🔐🏠
- `PUT /tasks/:id` 🔐🏠(yetkili) · `POST /tasks/:id/cancel` 🔐🏠(yetkili)
- `POST /tasks/:id/claim` 🔐🏠: havuzdan üstlenme; görev başkası tarafından alındıysa 409
- `POST /tasks/:id/accept` · `POST /tasks/:id/reject` (`{ reason }`) · `POST /tasks/:id/start` · `POST /tasks/:id/complete` 🔐🏠(atanan kişi)
- `GET|POST /tasks/:id/comments` 🔐🏠 · `PUT|DELETE /comments/:id` 🔐🏠(sahibi veya moderatör)
- `GET|POST /tasks/:id/attachments` 🔐🏠 · `DELETE /attachments/:id` 🔐🏠
- `GET /tasks/:id/activities` 🔐🏠

## Puan ve mazeret
- `GET /workspaces/:id/leaderboard` 🔐🏠
- `GET /workspaces/:id/points/me` 🔐🏠
- `POST /penalties/:transactionId/excuse` 🔐 (cezayı alan kişi)
- `GET /workspaces/:id/excuses?status=beklemede` 🔐🏠(K, Y, YY:review_excuses)
- `POST /excuses/:id/approve|reject` 🔐🏠(aynı yetki)

## Duyurular
- `GET /announcements` 🔓: yayınlanmış, herkese açık platform duyuruları
- `GET /announcements/:slug` 🔓 veya 🔐🏠 (çalışma alanı duyurusuysa üyelik gerekir)
- `GET|POST /workspaces/:id/announcements` 🔐🏠(oluşturma: K, Y, YY:manage_content)
- `PUT|DELETE /announcements/:id` 🔐 (yetkili kişi veya admin)

## Galeri
- `GET /gallery` 🔓: genel galeri
- `GET|POST /workspaces/:id/gallery` 🔐🏠
- `DELETE /gallery/:id` 🔐 (sahibi, moderatör veya admin)

## Soru-Cevap ve SSS
- `GET /faqs` 🔓
- `GET|POST /workspaces/:id/questions` 🔐🏠
- `GET /questions/:slug` 🔐🏠 · `PUT|DELETE /questions/:id` 🔐
- `POST /questions/:id/answers` 🔐🏠 · `PUT|DELETE /answers/:id` 🔐
- `POST /answers/:id/accept` 🔐🏠

## Bildirimler
- `GET /notifications` 🔐 · `GET /notifications/unread-count` 🔐
- `POST /notifications/:id/read` 🔐 · `POST /notifications/read-all` 🔐

## Admin 👑 (`/api/admin`)
- `GET /stats`: kullanıcı, çalışma alanı ve görev sayıları; son 14 günün ziyaretçileri
- `GET /online`: çevrimiçi liste
- `GET /users` · `PUT /users/:id/status` (aktif/pasif) · `PUT /users/:id/role`
- `GET /workspaces` · `PUT /workspaces/:id/status` · `DELETE /workspaces/:id`
- `GET|POST /announcements` · `PUT|DELETE /announcements/:id`
- `GET|POST /faqs` · `PUT|DELETE /faqs/:id`
- `GET|POST /gallery` · `DELETE /gallery/:id`
- `GET /moderation/comments` · `DELETE /moderation/comments/:id`, ayrıca soru ve cevaplar için aynı yapı

## Sayfa rotaları (HTML, `/api` dışında)
`/` · `/giris` · `/kayit` · `/panel` · `/profil` · `/bildirimler` · `/calisma-alanlari` · `/calisma-alanlari/:slug` · `/gorevler/:id` · `/duyurular` · `/duyurular/:slug` · `/sorular/:slug` · `/katil/:code` · `/site-haritasi` · `/sitemap.xml` · `/admin/*` · 404 için yedek rota
