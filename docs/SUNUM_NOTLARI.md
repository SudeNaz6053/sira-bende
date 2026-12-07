# SUNUM NOTLARI — Olası hoca soruları ve cevapları

Bu dosya her günün sonunda güncellenir (V47). Ajan, o gün yazılan kodu dosya dosya basit Türkçeyle anlatır ve buraya "olası hoca soruları ve cevapları" ekler. Sunumda kodla ilgili sorulara hazırlanmak içindir.

## Gün 0 — Altyapı (Faz 0, tamamlandı)

- **Soru: Uygulama başlarken `.env` içindeki bir bilgi eksikse ne oluyor, şifreler loglara düşebilir mi?**
  - **Cevap:** `server/app.js` ve `server/config/database.js` açılışta zorunlu ortam değişkenlerini kontrol eder. Eksik varsa değeri değil **yalnızca eksik değişkenin adını** yazarak uygulamayı güvenli biçimde durdurur; koda yedek şifre (`|| '1234'`) yazılmaz.
- **Soru: Sunucu neden `0.0.0.0` yerine `127.0.0.1` dinliyor?**
  - **Cevap:** Geliştirme ortamında sunucunun aynı Wi-Fi/ağdaki diğer cihazlara açık kalmaması için `app.listen(PORT, '127.0.0.1')` kullanıldı; yalnızca bu bilgisayardan erişilebilir.
- **Soru: `app.disable('x-powered-by')` satırı ne işe yarıyor?**
  - **Cevap:** Express varsayılan olarak her HTTP yanıtına `X-Powered-By: Express` başlığı ekler. Saldırganlara hangi altyapıyı kullandığımızı ilan etmemek için kapattık.

## Gün 1 — Veritabanı (tamamlandı — 6 Aralık 2026)

- **Soru: Neden ham SQL yerine Sequelize ORM kullandınız? SQL Injection'ı nasıl engelliyorsunuz?**
  - **Cevap:** Sequelize model metotları (`findOne`, `findAll`, `create`, `bulkCreate`) kullanıcıdan gelen verileri SQL metnine birleştirmez; arka planda `mysql2` üzerinden parametreli sorgu (prepared statement) olarak gönderir. Böylece SQL Injection engellenir.
- **Soru: Bir kullanıcı nasıl bir çalışma alanında "kurucu" iken başka bir alanda normal "üye" olabiliyor?**
  - **Cevap:** Çalışma alanı rolünü `users` tablosuna koymadık. `users` tablosunda yalnızca platform rolü (`user` veya `admin`) var. Çalışma alanı rolleri (`kurucu`, `yonetici`, `uye`) `workspace_members` ara tablosunda tutuluyor. Ayrıca `(user_id, workspace_id)` birleşik `UNIQUE` indeksiyle aynı kişinin aynı alana iki kez eklenmesi veritabanı seviyesinde engellendi.
- **Soru: Kullanıcıların puanları ve görevlerin "Gecikti" durumu neden ayrı bir tabloda veya sütunda tutulmuyor?**
  - **Cevap:** Veri tutarsızlığını önlemek için (normalizasyon). Puanlar `tasks` tablosunda `status = 'tamamlandi'` olan görevlerin zorluk katsayılarından (`kolay: 5`, `orta: 10`, `zor: 20`, `cok_zor: 30`) çalışma alanı bazında hesaplanır. "Gecikti" durumu da tamamlanmamış ve `due_date` tarihi geçmiş görevler için sayfa gösterilirken dinamik hesaplanır.
- **Soru: Bir sorguda yanlışlıkla kullanıcının `password_hash` alanının arayüze gitmesini nasıl önlediniz?**
  - **Cevap:** `User` modelinde `defaultScope` tanımlayarak `passwordHash` sütununu varsayılan olarak tüm sorgulardan hariç tuttuk (`exclude`). Yalnızca giriş ve şifre değiştirme doğrulamasında `User.scope('withPassword')` ile açıkça istendiğinde okunur.
- **Soru: `tasks` tablosunda neden `workspace_id` için `ON DELETE CASCADE`, `assigned_to` ve `created_by` için `ON DELETE SET NULL` kullandınız?**
  - **Cevap:** Bir çalışma alanı silinirse içindeki görevlerin tek başına anlamı kalmaz (`CASCADE`). Ancak bir kullanıcı silinirse çalışma alanının geçmiş görev kayıtları kaybolmamalıdır; görev korunur, yalnızca atanan/oluşturan alanı boşalır (`SET NULL`). Normal akışta ise kullanıcı silinmez, admin tarafından `is_active = false` yapılarak pasifleştirilir.
- **Soru: `sequelize.sync({ alter: true })` neden `app.js` içinde her sunucu açılışında çalışmıyor da `npm run db:sync` ile ayrı çalıştırılıyor?**
  - **Cevap:** `alter: true` tabloları modele uydurmak için `ALTER TABLE` çalıştırır; sütun daralmalarında veri kaybı riski taşır ve her yeniden başlatmada gereksiz şema sorgusu yapar. Bu yüzden yalnızca geliştirme aşamasında şema değiştiğinde `server/scripts/sync.js` üzerinden kontrollü çalıştırılır. Ayrıca MySQL'de `alter: true` tekrarlandığında `Too many keys` hatası oluşmaması için tüm `UNIQUE` kısıtlarını isimlendirilmiş `indexes` dizisiyle tanımladık.
- **Soru: `seed.js` içinde şifreleri neden `bcryptjs` ile elle hash'lediniz ve neden `hashSync` kullanmadınız?**
  - **Cevap:** `bulkCreate` toplu ekleme yaptığı için tekil model kancalarını (`beforeCreate`) varsayılan olarak çalıştırmaz; bu yüzden şifreleri `await bcrypt.hash(parola, 10)` ile önceden hash'leyip verdik. Node.js tek iş parçacıklı (single-threaded) olduğu için olay döngüsünü bloklamamak adına senkron `hashSync` yerine asenkron `await bcrypt.hash` kullandık. Tüm seed adımlarını da yarım veri kalmaması için `sequelize.transaction()` içine aldık.

## Gün 2 — Tasarım sistemi ("Yapboz"), oturum, kayıt/giriş/çıkış ve CSRF (7 Aralık 2026)

- **Soru: Oturum (session) yönetimini nasıl kurdunuz? Session içinde hangi verileri tutuyorsunuz ve neden?**
  - **Cevap:** `express-session` kullandık. Cookie adını varsayılan `connect.sid` yerine `sb.sid` yaptık; `httpOnly: true` (tarayıcı JavaScript'i `document.cookie` ile okuyamaz, XSS ile çalınamaz), `sameSite: 'lax'`, `maxAge: 2 saat`, `resave: false` ve `saveUninitialized: false` ayarlarını verdik. Geliştirmede HTTP üzerinde çalıştığımız için `secure: false` ve varsayılan `MemoryStore` kullanılıyor; canlı (HTTPS) ortamda `secure: true` ve Redis/MySQL gibi kalıcı bir session deposuna geçilir. Veri sızıntısı yüzeyini küçültmek için session'da **yalnızca** `userId`, `role` ve `name` tutulur; şifre özeti veya e-posta tutulmaz.
- **Soru: Giriş ve kayıt sonrasında neden `req.session.regenerate()` çağırıyorsunuz?**
  - **Cevap:** **Oturum sabitleme (Session Fixation)** saldırısını önlemek için. Saldırgan giriş öncesi bildiği bir oturum kimliğini kurbana kullandırmaya çalışsa bile, kullanıcı giriş yaptığında `regenerate()` eski oturum kimliğini iptal edip yepyeni bir `sb.sid` üretir.
- **Soru: CSRF koruması nasıl çalışıyor? Middleware sırası neden önemli ve `csurf` paketinin durumu nedir?**
  - **Cevap:** `app.js` içinde sıra `body okuyucular → cookie-parser → express-session → csurf({ cookie: false }) → locals → rotalar` şeklindedir. `cookie: false` verdiğimiz için CSRF gizli anahtarı ayrı bir cookie'de değil, doğrudan sunucudaki session içinde saklanır; bu yüzden `session` mutlaka `csurf`'ten önce çalışmalıdır. `locals` katmanı `res.locals.csrfToken = req.csrfToken()` ile her EJS formuna gizli `_csrf` alanını gönderir. Token eksik veya geçersizse `EBADCSRFTOKEN` hatası merkezi `errorHandler` tarafından yakalanır ve sunucu detayı sızdırmadan **403** sayfasına düşer. `csurf@1.11.0` paketinin bakımının durmuş olması (`deprecated`) dokümanlarımızda **bilinen risk** olarak kayıtlıdır; `sameSite: 'lax'`, `httpOnly` ve `helmet` CSP ile desteklenmiştir.
- **Soru: Çıkış işlemini neden `<a href="/cikis">` (GET) ile değil de POST formuyla yaptınız?**
  - **Cevap:** GET istekleri durum değiştirmemelidir ve CSRF korumasından muaftır. Çıkış GET olsaydı başka bir sitedeki `<img src="http://localhost:3000/cikis">` etiketi bile kullanıcının oturumunu düşürebilirdi. Bu yüzden çıkış yalnızca CSRF token'lı `POST /cikis` ile çalışır, `req.session.destroy()` ve `res.clearCookie('sb.sid')` çağrılır.
- **Soru: Kaba kuvvet (brute-force) ve kullanıcı sızdırma (user enumeration) saldırılarına karşı girişte ne yaptınız?**
  - **Cevap:** `POST /giris` rotasına `express-rate-limit` ile **15 dakikada en fazla 10 deneme** sınırı koyduk; 11. denemede **429** durum kodu ve Türkçe uyarı döner. Ayrıca e-posta sistemde hiç kayıtlı olmasa da şifre yanlış olsa da birebir aynı **"E-posta veya şifre hatalı."** mesajını veriyoruz ve kullanıcı bulunamadığında bile modül yüklenirken üretilen sahte bir bcrypt hash'iyle `await bcrypt.compare` çalıştırarak yanıt sürelerini eşitliyoruz (**zamanlama saldırısı / timing attack önlemi**).
- **Soru: Girişten sonra kullanıcının kaldığı sayfaya dönmesini sağlayan `?url=` parametresinde ne tür bir güvenlik açığı olabilirdi, nasıl kapattınız?**
  - **Cevap:** Doğrulanmazsa saldırgan `/giris?url=https://sahtesite.com` veya `/giris?url=//google.com` linki göndererek girişten hemen sonra kullanıcıyı dış siteye yönlendirebilir (**Open Redirect**). `server/utils/safeRedirect.js` yardımcımız yalnızca `/` ile başlayan, `//` ve `/\` ile başlamayan ve `:` içermeyen uygulama içi adreslere izin verir; aksi durumda güvenli biçimde `/` ana sayfasına yönlendirir.
- **Soru: Kayıtta şifreyi nasıl saklıyorsunuz ve birisi form verisine gizlice `role=admin` eklerse admin olabilir mi?**
  - **Cevap:** Şifreyi `await bcrypt.hash(password, 12)` ile **asenkron** olarak hash'liyoruz; Node.js'in tek iş parçacığını (event loop) kilitlememek için `hashSync` kullanmıyoruz. Ayrıca `User.create(req.body)` yazmıyoruz (**Mass Assignment koruması**); yalnızca doğrulanan ad, e-posta ve hash'lenmiş şifreyi seçip `role: 'user'` değerini sunucuda sabit atıyoruz. Body'den gelen `role` veya `id` alanları tamamen yok sayılır.
- **Soru: EJS şablonlarında ve Helmet CSP'de XSS'i nasıl engelliyorsunuz?**
  - **Cevap:** Kullanıcıdan gelen tüm verileri EJS'de yalnızca otomatik HTML escape yapan `<%= %>` etiketiyle basıyoruz. Helmet CSP'de `'unsafe-inline'` kapalıdır; hiçbir şablonda satır içi `<script>`, `onclick=` veya `style=""` kullanılmaz, tüm JS dosyaları `public/js/` altındadır.

## Gün 3 — Çalışma alanı, görevler, puan + yeni DB alanları (7 Aralık 2026)

- **Soru: IDOR (Insecure Direct Object Reference — Güvensiz Doğrudan Nesne Referansı) nedir? Görev ve üye işlemlerinde IDOR'u nasıl engellediniz?**
  - **Cevap:** IDOR, bir kullanıcının adresteki kimlik numarasını (`:id` veya `:userId`) tahmin edip değiştirerek başka bir çalışma alanına ait kaydı okuması veya değiştirmesidir. Bizim rotalarımızda hem `:slug` hem `:id` birlikte bulunur (`/calisma-alanlari/:slug/gorevler/:id/durum`). Önce `workspaceAccess` middleware'i `:slug` üzerinden çalışma alanını bulup kullanıcının üyeliğini doğrular; ardından `taskController` görevi yalnızca `Task.findByPk(id)` ile **değil**, `Task.findOne({ where: { id: taskId, workspaceId: req.workspace.id } })` koşuluyla arar. Böylece kullanıcı üyesi olduğu A alanının adresine B alanındaki bir görevin `id`'sini yazarsa kayıt bulunamaz ve **404** döner. Aynı şekilde görev atamasında da seçilen `assignedTo` kullanıcısının gerçekten o çalışma alanının üyesi olduğu sunucuda doğrulanır.
- **Soru: Neden çalışma alanının üyesi olmayan birine 403 (Yetkisiz) yerine 404 (Bulunamadı) döndürüyorsunuz? 404 ile 403 arasındaki farkı nasıl kurguladınız?**
  - **Cevap:** Güvenlik kararımız (G8) gereği özel çalışma alanlarının varlığını dışarıya sızdırmamak için. Üye olmayan birine `/calisma-alanlari/ev-arkadaslari` adresinde **403** döndürseydik, saldırgan sözlük taramasıyla sistemde hangi özel çalışma alanlarının var olduğunu öğrenebilirdi. Bu yüzden alan hiç yokmuş gibi standart **404** dönüyoruz. Buna karşılık kullanıcı o çalışma alanının zaten **üyesiyse** (örneğin `uye` rolündeyse) alanın varlığını zaten biliyordur; yetkisi olmayan bir işlem (alanı düzenleme, görev silme veya başkasının görevini ilerletme) denediğinde `requireWorkspaceRole` veya controller kontrolüyle **403** alır.
- **Soru: Çalışma alanı adreslerindeki `slug` nasıl üretiliyor? Türkçe karakterler ve aynı isimli alanlar çakıştığında ne oluyor? Alanın adı değişince slug neden değişmiyor?**
  - **Cevap:** `server/utils/slug.js` içinde `slugify(metin, { lower: true, strict: true, locale: 'tr' })` kullanıyoruz. `locale: 'tr'` sayesinde `ç→c, ğ→g, ı→i, İ→i, ö→o, ş→s, ü→u` dönüşümleri doğru yapılır ve `strict: true` özel sembolleri temizler. Veritabanında aynı slug varsa döngüyle sonuna `-2`, `-3` eklenerek benzersiz hâle getirilir (ayrıca `/calisma-alanlari/yeni` rotasıyla çakışmaması için `'yeni'` kelimesi ayrılmış kabul edilip `'yeni-2'` yapılır). Çalışma alanının adı sonradan düzenlendiğinde ise önceden paylaşılmış linklerin bozulmaması için `slug` alanı güncellenmez, sabit kalır.
- **Soru: `sequelize.transaction` nerelerde ve neden kullanıldı?**
  - **Cevap:** Birbirine bağlı birden fazla veritabanı yazma işleminin "ya hep ya hiç" (atomik) çalışması gereken yerlerde kullandık:
    1. **Çalışma alanı oluşturma:** Önce `workspaces` tablosuna alan eklenir, hemen ardından `workspace_members` tablosuna oluşturan kişi `'kurucu'` olarak yazılır. İkinci adım hata verirse transaction otomatik `rollback` yapar; böylece sahipsiz (kurucusuz) çalışma alanı kalmaz.
    2. **Üye çıkarma ve alandan ayrılma:** Kişinin o alandaki henüz tamamlanmamış (`status != 'tamamlandi'`) görevlerinde `assigned_to = NULL` yapılarak görevler havuza düşürülür ve ardından `workspace_members` üyelik kaydı silinir. İki işlem aynı transaction içinde olduğu için yarım kalma riski yoktur.
- **Soru: Puan ve seviye hesabı nasıl çalışıyor? Bir görev "Tamamlandı" durumundan geri alınırsa veya silinirse puanlar bozulur mu?**
  - **Cevap:** Ayrı bir `points` tablosu tutmadık; tüm kuralları `server/utils/points.js` içinde tek merkezde tanımladık (`kolay: 5`, `orta: 10`, `zor: 20`, `cok_zor: 30`; `Seviye = Math.floor(puan / 300) + 1`). Puan yalnızca durumu `tamamlandi` olan ve bir üyeye atanmış (`assigned_to IS NOT NULL`) görevlerden anlık toplanır. Görev tamamlandığında `completed_at = şimdi` yazılır; eğer görev önceki duruma geri alınırsa `status = 'devam_ediyor'` ve `completed_at = NULL` yapılır. Puan her seferinde güncel görev durumlarından hesaplandığı için görev geri alındığında veya silindiğinde üyenin puanı ve sıralaması da hiçbir senkronizasyon hatası olmadan anında güncellenir.
- **Soru: Kullanıcı tarayıcı geliştirici araçlarıyla POST isteğine `status=tamamlandi` ekleyerek görevi tek adımda tamamlayabilir mi?**
  - **Cevap:** Hayır. `POST .../gorevler/:id/durum` rotası `req.body.status` alanını hiç okumaz (**Mass Assignment ve iş akışı koruması**). Yalnızca `direction` (`ileri` / `geri`) bilgisini alır ve görevin veritabanındaki mevcut durumuna bakarak bir sonraki geçerli adımı (`atandi → devam_ediyor → tamamlandi`) sunucuda kendisi belirler.
- **Soru: Kurucu veya yönetici çalışma alanında yetkili olduğu hâlde neden başkasının görevini "Başla" veya "Tamamla" diyerek ilerletemiyor da yalnızca "Geri" alabiliyor?**
  - **Cevap:** **Adil puan kuralı** gereği puan sadece işi yapan kişinin kendi işaretlemesiyle kazanılır. Kurucu veya yönetici başkasının görevini ilerletmeye çalışırsa sunucu **403** döndürür ve arayüzde de başkasının görevinde "Başla/Tamamla" butonu gösterilmez. Buna karşılık bir üye görevi yanlışlıkla "Tamamlandı" veya "Devam Ediyor" olarak işaretlerse, hatalı puanı veya durumu düzeltebilmek için görevin sahibiyle birlikte kurucu ve yönetici de **Geri** alma yetkisine sahiptir. Henüz kimseye atanmamış (havuzdaki) görevlerde ise hiçbir durum butonu gösterilmez ve durum değişikliği sunucuda reddedilir.

## Gün 4 — Ana sayfa (dashboard), ziyaretçi sayacı, çevrimiçi sayısı, site haritası
_Henüz yapılmadı._

## Gün 5 — Duyurular ve SSS
_Henüz yapılmadı._

## Gün 6 — Galeri ve profil fotoğrafı
_Henüz yapılmadı._

## Gün 7 — Soru-Cevap
_Henüz yapılmadı._

## Gün 8 — Admin paneli
_Henüz yapılmadı._

## Gün 9 — Ek özellikler (Görev Havuzu, arama, bildirim zili, rozetler, takvim)
_Henüz yapılmadı._

## Genel sorular (taslak)

- **Neden session, JWT değil?** Sayfalar sunucuda üretildiği için oturum sunucuda tutulur; tarayıcıda yalnızca HttpOnly session cookie'si vardır. "Token isteri" CSRF token'ı ile karşılanır.
- **CSRF nedir, nasıl korunuyorsunuz?** Tarayıcı cookie'yi otomatik gönderdiği için başka bir site adımıza form gönderebilir. Her formda gizli `_csrf` alanı vardır; `csurf` bunu session'daki anahtarla doğrular. Token'sız istek 403 alır.
- **Neden `sync({ alter: true })`?** Derste gösterilen yöntem; tablolar modellerden oluşur. Sunucu açılışında değil, `npm run db:sync` ile elle çalıştırılır; çünkü `alter` tabloyu değiştirir ve veri kaybı riski taşır.
- **`csurf` neden deprecated ama kullanıyorsunuz?** Bilinen risktir (V38); `sameSite: lax` cookie, helmet ve `npm audit` ile azaltıldı. Gerçek üründe bakımı süren bir çözüme geçilir.
