'use strict';

const bcrypt = require('bcryptjs');
const slugify = require('slugify');
const {
  sequelize,
  testConnection,
  User,
  Workspace,
  WorkspaceMember,
  Task,
  Announcement,
  GalleryImage,
  Faq,
  Question,
  Answer,
  UserSession,
  VisitorLog,
} = require('../models');

const SALT_ROUNDS = 10;

// Güvenlik kuralı G1 (SECURITY.md §2): 8-64 karakter, en az bir harf ve bir rakam.
function isValidPasswordPolicy(password) {
  if (typeof password !== 'string') return false;
  if (password.length < 8 || password.length > 64) return false;
  const hasLetter = /[a-zA-ZçğıöşüÇĞİÖŞÜ]/.test(password);
  const hasDigit = /\d/.test(password);
  return hasLetter && hasDigit;
}

function makeSlug(text) {
  return slugify(text, { lower: true, strict: true, locale: 'tr' });
}

function daysFromNow(days, extraHours = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  if (extraHours !== 0) {
    date.setHours(date.getHours() + extraHours);
  }
  return date;
}

async function seedDatabase() {
  // 1) Zorunlu seed ortam değişkenlerini kontrol et (değer asla yazdırılmaz — SECURITY.md §12, §13, V49).
  // DEMO_USER_PASSWORD için ADMIN_PASSWORD'a geri dönüş (||) yapılmaz; eksikse betik durur.
  const requiredSeedEnv = ['ADMIN_EMAIL', 'ADMIN_PASSWORD', 'DEMO_USER_PASSWORD'];
  const missing = requiredSeedEnv.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`[HATA] Zorunlu seed ortam değişkenleri eksik: ${missing.join(', ')}`);
    console.error('Çözüm: .env dosyasındaki ilgili alanları (.env.example dosyasına bakarak) doldurun.');
    process.exit(1);
  }

  const adminEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const adminPlainPassword = process.env.ADMIN_PASSWORD;
  const demoPlainPassword = process.env.DEMO_USER_PASSWORD;

  if (!isValidPasswordPolicy(adminPlainPassword)) {
    console.error('[HATA] ADMIN_PASSWORD parola kuralını karşılamıyor (8-64 karakter, en az bir harf ve bir rakam olmalı).');
    process.exit(1);
  }

  if (!isValidPasswordPolicy(demoPlainPassword)) {
    console.error('[HATA] DEMO_USER_PASSWORD parola kuralını karşılamıyor (8-64 karakter, en az bir harf ve bir rakam olmalı).');
    process.exit(1);
  }

  let transaction;

  try {
    await testConnection();

    // 2) Parolaları asenkron olarak bcryptjs ile hash'le (SECURITY.md §2: hashSync kullanılmaz).
    // bulkCreate model kancalarını çalıştırmadığı için hash işlemi burada elle ve ayrı salt ile yapılır.
    const adminPasswordHash = await bcrypt.hash(adminPlainPassword, SALT_ROUNDS);
    const adminHashVerified = await bcrypt.compare(adminPlainPassword, adminPasswordHash);
    if (!adminHashVerified) {
      throw new Error('Şifre doğrulama kontrolü başarısız oldu.');
    }

    const demoAccounts = [
      { firstName: 'Ayşe', lastName: 'Yılmaz', email: 'ayse@sirabende.test' },
      { firstName: 'Mehmet', lastName: 'Kaya', email: 'mehmet@sirabende.test' },
      { firstName: 'Zeynep', lastName: 'Demir', email: 'zeynep@sirabende.test' },
      { firstName: 'Can', lastName: 'Öztürk', email: 'can@sirabende.test' },
      { firstName: 'Elif', lastName: 'Çelik', email: 'elif@sirabende.test' },
    ];

    const demoUsersPayload = await Promise.all(
      demoAccounts.map(async (account) => ({
        firstName: account.firstName,
        lastName: account.lastName,
        email: account.email,
        passwordHash: await bcrypt.hash(demoPlainPassword, SALT_ROUNDS),
        role: 'user',
        isActive: true,
      }))
    );

    transaction = await sequelize.transaction();

    // 3) Yeniden çalıştırılabilirlik için mevcut kayıtları bağımlılık sırasıyla (çocuk -> ebeveyn) temizle.
    await Answer.destroy({ where: {}, transaction });
    await Question.destroy({ where: {}, transaction });
    await Faq.destroy({ where: {}, transaction });
    await GalleryImage.destroy({ where: {}, transaction });
    await Announcement.destroy({ where: {}, transaction });
    await Task.destroy({ where: {}, transaction });
    await WorkspaceMember.destroy({ where: {}, transaction });
    await Workspace.destroy({ where: {}, transaction });
    await UserSession.destroy({ where: {}, transaction });
    await VisitorLog.destroy({ where: {}, transaction });
    await User.destroy({ where: {}, transaction });

    // 4) Kullanıcıları toplu ekle (1 admin + 5 demo kullanıcı)
    await User.bulkCreate(
      [
        {
          firstName: 'Sistem',
          lastName: 'Yöneticisi',
          email: adminEmail,
          passwordHash: adminPasswordHash,
          role: 'admin',
          isActive: true,
        },
        ...demoUsersPayload,
      ],
      { validate: true, transaction }
    );

    const createdUsers = await User.findAll({ transaction });
    const usersByEmail = new Map(createdUsers.map((u) => [u.email, u]));

    const ayse = usersByEmail.get('ayse@sirabende.test');
    const mehmet = usersByEmail.get('mehmet@sirabende.test');
    const zeynep = usersByEmail.get('zeynep@sirabende.test');
    const can = usersByEmail.get('can@sirabende.test');
    const elif = usersByEmail.get('elif@sirabende.test');
    const adminUser = usersByEmail.get(adminEmail);

    // 5) Çalışma alanlarını toplu ekle (2 adet: biri 'ev', biri 'proje')
    const homeWorkspaceName = 'Öğrenci Evi Ortak İşler';
    const projectWorkspaceName = 'Web Programlama Proje Ekibi';
    const homeSlug = makeSlug(homeWorkspaceName);
    const projectSlug = makeSlug(projectWorkspaceName);

    await Workspace.bulkCreate(
      [
        {
          name: homeWorkspaceName,
          slug: homeSlug,
          category: 'ev',
          description: 'Ev arkadaşları arasında haftalık temizlik, mutfak düzeni ve market alışverişi paylaşımı.',
        },
        {
          name: projectWorkspaceName,
          slug: projectSlug,
          category: 'proje',
          description: 'Dönem projesi için veritabanı, sunucu, arayüz ve sunum görevlerinin dengeli dağılımı.',
        },
      ],
      { validate: true, transaction }
    );

    const createdWorkspaces = await Workspace.findAll({ transaction });
    const workspacesBySlug = new Map(createdWorkspaces.map((w) => [w.slug, w]));

    const homeWorkspace = workspacesBySlug.get(homeSlug);
    const projectWorkspace = workspacesBySlug.get(projectSlug);

    // 6) Çalışma alanı üyeliklerini toplu ekle
    // K1 tasarım kararı: aynı kullanıcı (örn. Ayşe ve Zeynep) farklı alanlarda farklı role sahiptir.
    await WorkspaceMember.bulkCreate(
      [
        { workspaceId: homeWorkspace.id, userId: ayse.id, role: 'kurucu' },
        { workspaceId: homeWorkspace.id, userId: mehmet.id, role: 'yonetici' },
        { workspaceId: homeWorkspace.id, userId: zeynep.id, role: 'uye' },
        { workspaceId: homeWorkspace.id, userId: can.id, role: 'uye' },

        { workspaceId: projectWorkspace.id, userId: zeynep.id, role: 'kurucu' },
        { workspaceId: projectWorkspace.id, userId: can.id, role: 'yonetici' },
        { workspaceId: projectWorkspace.id, userId: ayse.id, role: 'uye' },
        { workspaceId: projectWorkspace.id, userId: elif.id, role: 'uye' },
      ],
      { validate: true, transaction }
    );

    // 7) Görevleri toplu ekle (14 görev: her durum, her zorluk, son 7 güne yayılmış tamamlananlar,
    //    3 adet assignedTo: null havuz görevi ve 2 adet süresi geçmiş/gecikmiş görev)
    await Task.bulkCreate(
      [
        // --- Öğrenci Evi Ortak İşler (7 görev) ---
        {
          workspaceId: homeWorkspace.id,
          createdBy: ayse.id,
          assignedTo: mehmet.id,
          title: 'Haftalık mutfak ve ocak temizliği',
          description: 'Tezgâh, ocak ve mutfak zemininin detaylı temizlenmesi.',
          difficulty: 'zor',
          status: 'tamamlandi',
          dueDate: daysFromNow(-5),
          completedAt: daysFromNow(-6),
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: ayse.id,
          assignedTo: ayse.id,
          title: 'Banyo ve koridor paspası',
          description: 'Ortak kullanım alanlarının dezenfekte edilmesi ve paspaslanması.',
          difficulty: 'orta',
          status: 'tamamlandi',
          dueDate: daysFromNow(-2),
          completedAt: daysFromNow(-3),
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: mehmet.id,
          assignedTo: zeynep.id,
          title: 'Ortak elektrik ve internet faturasının ödenmesi',
          description: 'Aylık faturaların ödenip makbuz tutarının paylaşılması.',
          difficulty: 'kolay',
          status: 'tamamlandi',
          dueDate: daysFromNow(0),
          completedAt: daysFromNow(-1),
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: mehmet.id,
          assignedTo: zeynep.id,
          title: 'Market alışverişi ve damacana su siparişi',
          description: 'Ortak kahvaltılık eksikleri ve 2 damacana su siparişi.',
          difficulty: 'orta',
          status: 'devam_ediyor',
          dueDate: daysFromNow(2),
          completedAt: null,
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: ayse.id,
          assignedTo: can.id,
          title: 'Çöplerin çıkarılması ve geri dönüşüm ayrıştırması',
          description: 'Mutfak çöpü ve cam/plastik atıkların bina önüne indirilmesi.',
          difficulty: 'kolay',
          status: 'atandi',
          dueDate: daysFromNow(-2), // Süresi geçmiş ve tamamlanmamış -> arayüzde "Gecikti" etiketi alır
          completedAt: null,
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: ayse.id,
          assignedTo: null, // Havuz görevi 1
          title: 'Buzdolabı iç raflarının düzenlenmesi',
          description: 'Son kullanma tarihi yaklaşan ürünlerin ayrılması ve rafların silinmesi.',
          difficulty: 'orta',
          status: 'atandi',
          dueDate: daysFromNow(4),
          completedAt: null,
        },
        {
          workspaceId: homeWorkspace.id,
          createdBy: mehmet.id,
          assignedTo: null, // Havuz görevi 2
          title: 'Balkon ve salon camlarının silinmesi',
          description: 'Hafta sonu ortak yaşam alanı camlarının temizlenmesi.',
          difficulty: 'zor',
          status: 'atandi',
          dueDate: daysFromNow(6),
          completedAt: null,
        },

        // --- Web Programlama Proje Ekibi (7 görev) ---
        {
          workspaceId: projectWorkspace.id,
          createdBy: zeynep.id,
          assignedTo: ayse.id,
          title: 'Veritabanı şeması ve Sequelize modellerinin kurulması',
          description: '11 tablonun ilişkileri ve doğrulama kurallarıyla hazırlanması.',
          difficulty: 'cok_zor',
          status: 'tamamlandi',
          dueDate: daysFromNow(-4),
          completedAt: daysFromNow(-5),
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: zeynep.id,
          assignedTo: zeynep.id,
          title: 'Kayıt, giriş, oturum ve CSRF güvenlik katmanı',
          description: 'express-session, csurf, bcryptjs ve rate-limit entegrasyonunun tamamlanması.',
          difficulty: 'cok_zor',
          status: 'tamamlandi',
          dueDate: daysFromNow(-1),
          completedAt: daysFromNow(-2),
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: zeynep.id,
          assignedTo: can.id,
          title: 'Yapboz tema değişkenleri ve karanlık mod desteği',
          description: 'Cam görünümlü kartlar, kontrast testleri ve LocalStorage tema kalıcılığı.',
          difficulty: 'zor',
          status: 'tamamlandi',
          dueDate: daysFromNow(-3),
          completedAt: daysFromNow(-4),
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: zeynep.id,
          assignedTo: can.id,
          title: 'Çalışma alanı detay ekranı ve görev kartları',
          description: 'Kategori renk şeritleri, ilerleme çubuğu ve 3 sütunlu görev panosu.',
          difficulty: 'zor',
          status: 'devam_ediyor',
          dueDate: daysFromNow(3),
          completedAt: null,
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: can.id,
          assignedTo: elif.id,
          title: 'Mobil görünüm (360 px) taşma ve kontrast kontrolü',
          description: 'Dar ekranlarda yan menü çekmecesi ve kart ızgarasının test edilmesi.',
          difficulty: 'orta',
          status: 'devam_ediyor',
          dueDate: daysFromNow(-1), // Süresi geçmiş ve tamamlanmamış -> "Gecikti"
          completedAt: null,
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: can.id,
          assignedTo: elif.id,
          title: 'Sunum senaryosu ve 10 kriter kontrol listesi',
          description: '10 değerlendirme kriterinin sayfa sayfa gösterim sırasının yazılması.',
          difficulty: 'kolay',
          status: 'atandi',
          dueDate: daysFromNow(5),
          completedAt: null,
        },
        {
          workspaceId: projectWorkspace.id,
          createdBy: zeynep.id,
          assignedTo: null, // Havuz görevi 3
          title: 'Örnek galeri görsellerinin telifsiz olarak hazırlanması',
          description: 'Galeri modülü sunumu için 5 MB altı örnek görsellerin seçilmesi.',
          difficulty: 'kolay',
          status: 'atandi',
          dueDate: daysFromNow(7),
          completedAt: null,
        },
      ],
      { validate: true, transaction }
    );

    // 8) Duyurular (Gün 5): 3 yayınlanmış + 1 taslak. Slug'lar Türkçe karakter dönüşümünü gösterir
    //    (ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u). Yazar admin'dir; içerik düz metindir.
    const announcementSeeds = [
      {
        title: 'Çalışma Alanı Özelliği Yayında!',
        content:
          'Artık ev, ders grubu, kulüp veya iş ekibin için ayrı çalışma alanları oluşturabilirsin.\n\nHer alanda kendi rolün olur: kurucu, yönetici ya da üye. Görevleri üyelere atayabilir, tamamlanan işlerin puanlarını alan içinde takip edebilirsin.',
        isPublished: true,
        createdAt: daysFromNow(-1),
      },
      {
        title: 'Görev Havuzu ve Adil Puan Sistemi',
        content:
          'Kimseye atanmamış görevler havuza düşer. Havuzdaki bir işi ilk alan kişi sorumluluğu üstlenir.\n\nPuanlar görevin zorluğuna göre hesaplanır: Kolay 5, Orta 10, Zor 20, Çok Zor 30. Böylece emek, herkesin gözü önünde adil biçimde görünür.',
        isPublished: true,
        createdAt: daysFromNow(-3),
      },
      {
        title: 'Yeni Yapboz Tasarımı: Işıl Işıl Bir Arayüz',
        content:
          'Arayüzü baştan tasarladık! Her çalışma alanı artık bir yapboz: üyeler görevlerini tamamladıkça parçalar renkleniyor.\n\nKoyu ve açık tema arasında tek tıkla geçiş yapabilirsin. Seçimin tarayıcında hatırlanır.',
        isPublished: true,
        createdAt: daysFromNow(-6),
      },
      {
        title: 'Gelecek Sürüm Planı (Taslak)',
        content:
          'Bu duyuru henüz yayınlanmadı. Takvim görünümü, bildirimler ve rozetler üzerinde çalışıyoruz; ayrıntılar netleşince paylaşılacak.',
        isPublished: false,
        createdAt: daysFromNow(0),
      },
    ];

    await Announcement.bulkCreate(
      announcementSeeds.map((item) => ({
        userId: adminUser.id,
        title: item.title,
        slug: makeSlug(item.title),
        content: item.content,
        isPublished: item.isPublished,
        createdAt: item.createdAt,
      })),
      { validate: true, transaction }
    );

    // 9) SSS (Gün 5): platformu anlatan 6 örnek kayıt, sıra numarasına göre listelenir.
    await Faq.bulkCreate(
      [
        {
          question: 'Sıra Bende nedir, ne işe yarar?',
          answer:
            'Sıra Bende; ev, ders grubu, kulüp veya iş ekibi gibi ortamlarda görev ve sorumlulukları adil paylaşmanı sağlayan bir platformdur. Görevleri üyelere atar, kimin ne kadar katkı verdiğini puanlarla görürsün.',
          sortOrder: 10,
        },
        {
          question: 'Puan nasıl hesaplanır?',
          answer:
            'Puan, tamamladığın görevlerin zorluğundan hesaplanır: Kolay 5, Orta 10, Zor 20, Çok Zor 30 puan. Görev geri alınırsa puan da düşer. Seviye ise toplam puanın 300\'e bölümüne 1 eklenerek bulunur.',
          sortOrder: 20,
        },
        {
          question: 'Görev Havuzu nedir?',
          answer:
            'Kimseye atanmamış görevler Görev Havuzu\'nda bekler. Havuzdaki bir görevi üstlenen kişi o görevin sahibi olur. Bir üye çalışma alanından ayrılırsa tamamlanmamış görevleri de havuza düşer.',
          sortOrder: 30,
        },
        {
          question: 'Çalışma alanında hangi roller var?',
          answer:
            'Üç rol vardır:\n- Kurucu: alanı oluşturan kişidir; üyeleri ve rolleri yönetir, alanı silebilir.\n- Yönetici: görev oluşturur, üye ekler ve çıkarır.\n- Üye: kendine atanan görevleri yürütür.\nRoller çalışma alanına göre değişir; aynı kişi bir alanda kurucu, başka bir alanda üye olabilir.',
          sortOrder: 40,
        },
        {
          question: 'Bir görevin gecikmesi nasıl belirlenir?',
          answer:
            'Görevin son tarihi geçmişse ve görev henüz tamamlanmadıysa "Gecikti" etiketi görünür. Son tarih, seçilen günün sonuna (23:59) kadar geçerlidir. Tamamlanan görevler gecikmiş sayılmaz.',
          sortOrder: 50,
        },
        {
          question: 'Verilerim başkalarına görünür mü?',
          answer:
            'Çalışma alanlarını yalnızca üyeleri görebilir. E-posta adresin diğer üyelere gösterilmez. Herkese açık olanlar yalnızca duyurular, galeri, SSS ve soru-cevap sayfalarıdır.',
          sortOrder: 60,
        },
      ].map((item) => ({ ...item, isActive: true })),
      { validate: true, transaction }
    );

    // 10) Soru-Cevap (Gün 7): farklı demo kullanıcılardan 3 Türkçe soru (slug dönüşümü örneğiyle)
    //     ve her birine eskiden yeniye sıralı 2-3 cevap (toplam 8 cevap).
    const q1Title = 'Öğrenci evinde bulaşık ve çöp sırasını nasıl adil kuruyorsunuz?';
    const q2Title = 'Dönem projelerinde görev zorluklarını belirlerken nasıl uzlaşıyorsunuz?';
    const q3Title = 'Çalışma alanında kimsenin almadığı havuz görevleri için ne yapıyorsunuz?';

    const q1Slug = makeSlug(q1Title);
    const q2Slug = makeSlug(q2Title);
    const q3Slug = makeSlug(q3Title);

    await Question.bulkCreate(
      [
        {
          userId: mehmet.id,
          title: q1Title,
          slug: q1Slug,
          content:
            'Dört kişilik öğrenci evimizde hafta içi ders saatlerimiz çok farklı olduğu için temizlik ve çöp çıkarma işleri hep aynı kişilere kalabiliyor.\n\nHaftalık sabit gün belirlemek mi daha iyi çalışıyor, yoksa işleri puanlayıp sırayla devretmek mi? Deneyimlerinizi merak ediyorum.',
          createdAt: daysFromNow(-5),
        },
        {
          userId: elif.id,
          title: q2Title,
          slug: q2Slug,
          content:
            'Dört kişilik yazılım proje ekibimizde veritabanı kurulumu ile sunum slaytlarının hazırlanması aynı emeği gerektirmiyor.\n\nGörev açarken Kolay, Orta, Zor ve Çok Zor seviyelerini neye göre seçiyorsunuz? Sonradan itiraz olmaması için nasıl bir kural koydunuz?',
          createdAt: daysFromNow(-3),
        },
        {
          userId: ayse.id,
          title: q3Title,
          slug: q3Slug,
          content:
            'Ev veya kulüp çalışma alanımızda bazı görevleri gönüllü alınması için havuza bırakıyoruz ama özellikle hafta sonu temizliği gibi zor işler birkaç gün sahipsiz kalabiliyor.\n\nHavuzda bekleyen görevlerin gecikmemesi için aranızda nasıl bir yöntem uyguluyorsunuz?',
          createdAt: daysFromNow(-1),
        },
      ],
      { validate: true, transaction }
    );

    const createdQuestions = await Question.findAll({ transaction });
    const questionsBySlug = new Map(createdQuestions.map((q) => [q.slug, q]));

    const q1 = questionsBySlug.get(q1Slug);
    const q2 = questionsBySlug.get(q2Slug);
    const q3 = questionsBySlug.get(q3Slug);

    await Answer.bulkCreate(
      [
        // Soru 1 cevapları (3 cevap, eskiden yeniye)
        {
          questionId: q1.id,
          userId: ayse.id,
          content:
            'Biz sabit gün yerine puan sistemine geçtik. Mutfak temizliği gibi yorucu bir işi yapan kişi yüksek puan alıyor; çöp çıkarma ve market gibi kolay işleri diğer arkadaşlar tamamlayarak puanı dengeliyor.',
          createdAt: daysFromNow(-5, 3),
        },
        {
          questionId: q1.id,
          userId: zeynep.id,
          content:
            'Sınav haftalarında herkesin programı değiştiği için sabit gün bizde hep aksadı. Görevlere son tarih koyup 2 gün öncesinden kimin müsait olduğuna göre atamak çok daha rahat oldu.',
          createdAt: daysFromNow(-4, 2),
        },
        {
          questionId: q1.id,
          userId: can.id,
          content:
            'Küçük bir ipucu: büyük temizliği tek görev yapmak yerine "ocak ve tezgâh", "banyo", "salon süpürme" diye ayrı görevlere bölünce kimse gözünde büyütmüyor.',
          createdAt: daysFromNow(-4, 6),
        },

        // Soru 2 cevapları (2 cevap, eskiden yeniye)
        {
          questionId: q2.id,
          userId: zeynep.id,
          content:
            'Biz tahmini süreye bakıyoruz: 30 dakikadan kısa işler Kolay, 1-2 saatlik işler Orta, yarım gün sürenler Zor, tüm mimariyi etkileyen işler Çok Zor oluyor. Görevi açarken ekipçe 2 dakikada kararlaştırıyoruz.',
          createdAt: daysFromNow(-3, 4),
        },
        {
          questionId: q2.id,
          userId: mehmet.id,
          content:
            'Ek olarak bir görev beklenenden çok uzarsa yöneticiden zorluk derecesini güncellemesini istiyoruz; böylece herkesin puanı gerçek emeğini yansıtıyor.',
          createdAt: daysFromNow(-2, 1),
        },

        // Soru 3 cevapları (3 cevap, eskiden yeniye)
        {
          questionId: q3.id,
          userId: can.id,
          content:
            'Havuzdaki görev 48 saat boyunca alınmazsa o hafta puanı en düşük olan üyeye atıyoruz. Bu kuralı baştan koyunca herkes havuzdan kendine uygun işi erkenden seçmeye başladı.',
          createdAt: daysFromNow(-1, 2),
        },
        {
          questionId: q3.id,
          userId: elif.id,
          content:
            'Kimsenin almak istemediği işlerin zorluk seviyesini bir kademe artırmak da işe yarıyor. Zor veya Çok Zor olunca puan getirisi arttığı için gönüllü bulmak kolaylaşıyor.',
          createdAt: daysFromNow(-1, 5),
        },
        {
          questionId: q3.id,
          userId: zeynep.id,
          content:
            'Biz pazar akşamı 10 dakikalık kısa bir kontrol yapıyoruz; havuzda kalan iş varsa hemen o anda paylaşıp yeni haftaya temiz başlıyoruz.',
          createdAt: daysFromNow(-1, 8),
        },
      ],
      { validate: true, transaction }
    );

    await transaction.commit();

    console.log('Seed işlemi başarıyla tamamlandı:');
    console.log('- 6 kullanıcı eklendi (1 admin + 5 demo kullanıcı, tüm şifreler bcrypt ile hash\'lendi).');
    console.log('- 2 kategorili çalışma alanı (ev, proje) ve 8 üyelik eklendi.');
    console.log('- 14 görev eklendi (6 tamamlandı, 3 devam ediyor, 5 atandı; 3 havuz ve 2 gecikmiş görev dahil).');
    console.log('- 4 duyuru eklendi (3 yayınlanmış + 1 taslak).');
    console.log('- 6 SSS kaydı eklendi.');
    console.log('- 3 topluluk sorusu ve 8 cevap eklendi.');
  } catch (err) {
    if (transaction) {
      await transaction.rollback();
    }
    console.error('[HATA] Seed işlemi başarısız:', err instanceof Error ? err.message : 'Bilinmeyen hata');
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seedDatabase();
