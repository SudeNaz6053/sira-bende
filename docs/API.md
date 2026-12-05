# API — Sıra Bende (sayfa rotaları)

> **Güncelleme (5 Aralık 2026, V36):** Ayrı bir JSON API **yoktur**. Uygulama sunucu taraflı sayfalar üretir (EJS). Bu doküman rotaları listeler: **GET** bir sayfa gösterir, **POST** bir form işlemini yapar. HTML formları yalnızca GET ve POST gönderebildiği için silme ve güncelleme de POST ile yapılır (`/sil`, `/duzenle`). Hiçbir rota henüz yazılmadı.

**Genel kurallar:**
- Her POST formunda gizli `_csrf` alanı bulunur (`csurf`). Token yoksa veya geçersizse **403** döner. Dosya yükleyen (multipart) formlarda token, multer'dan **sonra** kontrol edilir (`SECURITY.md` §5).
- GET istekleri veri değiştirmez. Çıkış bile POST'tur.
- İşlem sonrası kullanıcı bir sayfaya yönlendirilir (POST → Redirect → GET) ve session'daki geçici (flash) mesaj toast olarak gösterilir.
- Hata durumları: giriş yoksa `/giris?url=<adres>` yönlendirmesi; üye olmayanın çalışma alanına erişimi **404**; yetkisi yetmeyen üye veya admin olmayanın admin sayfası **403**; CSRF hatası **403**; doğrulama hatasında aynı form hata mesajlarıyla yeniden gösterilir.

**Kısaltmalar:**
- 🔓 herkese açık (ziyaretçi)
- 🔐 giriş gerekli (`isAuth`)
- 👑 admin (`isAuth` + `isAdmin`)
- 🏠 çalışma alanı üyeliği gerekli (`workspaceAccess`); parantez içinde rol şartı: K kurucu, Y yönetici, Ü üye

## Genel sayfalar
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /` | 🔓 | Ana sayfa: tanıtım, son duyurular, galeri önizlemesi, SSS (açılır-kapanır) |
| `GET /site-haritasi` | 🔓 | HTML site haritası |
| `GET /sitemap.xml` | 🔓 | Dinamik XML (yalnızca herkese açık adresler ve yayınlanmış duyuru slug'ları) |
| `GET /duyurular` | 🔓 | Yayınlanmış duyuru listesi |
| `GET /duyurular/:slug` | 🔓 | Duyuru detayı (yayınlanmamış → 404) |
| `GET /galeri` | 🔓 | Galeri ızgarası ve tam ekran görüntüleyici |
| `GET /sorular` | 🔓 | Soru listesi |
| `GET /sorular/:slug` | 🔓 | Soru ve cevapları (ziyaretçi yalnızca okur) |
| Bulunamayan adres | 🔓 | 404 sayfası (en sonda yedek `app.use`) |

## Kimlik
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /kayit`, `POST /kayit` | 🔓 | Kayıt (rate limit: 15 dk 10 deneme) |
| `GET /giris`, `POST /giris` | 🔓 | Giriş (rate limit: 15 dk 10 deneme). `?url=` yalnızca `/` ile başlayan adres olabilir |
| `POST /cikis` | 🔐 | `session.destroy()` |

## Profil
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /profil` | 🔐 | Ad-soyad ve şifre formları, çalışma alanı puan özeti |
| `POST /profil` | 🔐 | Ad ve soyad güncelle |
| `POST /profil/sifre` | 🔐 | Şifre değiştir (mevcut şifre ile) |

## Soru-Cevap
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /sorular/yeni` | 🔐 | Soru sorma formu |
| `POST /sorular` | 🔐 | Soru oluştur (slug üretilir) |
| `POST /sorular/:id/cevaplar` | 🔐 | Cevap yaz |
| `POST /sorular/:id/sil` | 🔐 | Yalnızca sorunun sahibi (admin ise admin rotasını kullanır) |
| `POST /cevaplar/:id/sil` | 🔐 | Yalnızca cevabın sahibi |

## Çalışma alanları
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /calisma-alanlari` | 🔐 | Üyesi olduğum alanlar |
| `GET /calisma-alanlari/yeni`, `POST /calisma-alanlari` | 🔐 | Oluştur (oluşturan `kurucu` olur, slug üretilir) |
| `GET /calisma-alanlari/:slug` | 🔐🏠 | Genel bakış: üyeler, görevler, puan sıralaması |
| `POST /calisma-alanlari/:slug/uyeler` | 🔐🏠 (K, Y) | E-postayla üye ekle (yeni üye `uye` olur) |
| `POST /calisma-alanlari/:slug/uyeler/:memberId/rol` | 🔐🏠 (K) | Rol değiştir (`yonetici` / `uye`) |
| `GET /calisma-alanlari/:slug/puanlar` | 🔐🏠 | Puan sıralaması |

## Görevler
| Rota | Erişim | Açıklama |
|---|---|---|
| `GET /calisma-alanlari/:slug/gorevler/yeni` | 🔐🏠 (K, Y) | Görev formu (kişi dropdown'u yalnızca o alanın üyelerini listeler) |
| `POST /calisma-alanlari/:slug/gorevler` | 🔐🏠 (K, Y) | Görev oluştur |
| `GET /calisma-alanlari/:slug/gorevler/:id` | 🔐🏠 | Görev detayı ("Gecikti" etiketi hesaplanır) |
| `GET /calisma-alanlari/:slug/gorevler/:id/duzenle`, `POST /calisma-alanlari/:slug/gorevler/:id` | 🔐🏠 (K, Y) | Düzenle |
| `POST /calisma-alanlari/:slug/gorevler/:id/durum` | 🔐🏠 (atanan kişi) | `atandi → devam_ediyor → tamamlandi`; durum body'den değil, servisin bir sonraki adımından gelir |
| `POST /calisma-alanlari/:slug/gorevler/:id/sil` | 🔐🏠 (K, Y) | Görevi sil |

Görev adreslerinde `:id`, adresteki `:slug`'ın alanına ait olmak zorundadır; aksi halde 404 döner (IDOR koruması).

## Admin 👑 (`/admin`)
| Rota | Açıklama |
|---|---|
| `GET /admin` | İstatistikler (kullanıcı, çalışma alanı, görev, soru sayıları; ziyaretçi sayaçları; son 14 gün) |
| `GET /admin/kullanicilar`, `POST /admin/kullanicilar/:id/durum` | Kullanıcı listesi, aktif/pasif (admin kendini pasifleştiremez) |
| `GET /admin/cevrimici` | Çevrimiçi listesi (son 5 dakika, üye/misafir) |
| `GET /admin/duyurular`, `GET /admin/duyurular/yeni`, `POST /admin/duyurular` | Duyuru listesi ve oluşturma (multer + CSRF sırası) |
| `GET /admin/duyurular/:id/duzenle`, `POST /admin/duyurular/:id`, `POST /admin/duyurular/:id/sil` | Düzenle ve sil |
| `GET /admin/galeri`, `POST /admin/galeri`, `POST /admin/galeri/:id/sil` | Galeri yönetimi (yükleme: multer + magic bytes) |
| `GET /admin/sss`, `POST /admin/sss`, `POST /admin/sss/:id`, `POST /admin/sss/:id/sil` | SSS yönetimi |
| `GET /admin/sorular`, `POST /admin/sorular/:id/sil` | Soru moderasyonu |
| `POST /admin/cevaplar/:id/sil` | Cevap moderasyonu (cevaplar sorunun sayfasında/listesinde görünür) |

## Yardımcı
- Statik dosyalar: `/public` içeriği (`/css`, `/js`, `/img`) ve `/uploads` (yalnızca `uploads/public` içeriği).
- Her sayfa isteğinde `visitorTracker` çalışır; statik dosyalarda çalışmaz.
