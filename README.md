<div align="center">

# 🍲 Yurtta ne var?

**Yurdun günlük kahvaltı ve akşam yemeği listesi: yemekhanedeki listenin fotoğrafını çek, yapay zekâ günlere ayırsın, herkes görsün.**

[**menu.reisub.xyz**](https://menu.reisub.xyz)

![Next.js](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47a248?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-vision-8e75ff?logo=googlegemini&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?logo=docker&logoColor=white)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-yellow.svg)](LICENSE)

<img src="docs/screenshots/kapak.webp" alt="Kahvaltı, akşam yemeği ve haftalık görünüm ekranları" width="100%">

</div>

## Ne işe yarar?

Yurtlarda haftalık yemek listesi yemekhanenin duvarına asılır; görmek için aşağı inmek gerekir. **Yurtta ne var?** bu listeyi telefona taşır:

- 📸 **Fotoğraftan liste:** Bir öğrenci listenin fotoğrafını çeker, tabloya göre kırpar. Yapay zekâ tabloyu okur, her günü ayrı ayırır. Öğrenci kontrol edip yayınlar ve bütün hafta herkes için dolar.
- 🌅 **Öğüne göre değişen tema:** Kahvaltıda safran rengi bir sabah gökyüzü, akşamda mor bir alacakaranlık. Kartlar, arkadaki ışığı kıran "liquid glass" yüzeyler.
- ⭐ **Puan ve yorum:** "Nasıldı?" diye günün yemeğine puan verilir, yorum yazılır. Yalnızca o günün yemeğine.
- 🗓️ **Haftalık görünüm:** Haftanın bütün kahvaltı ve akşam menüleri tek ekranda.
- 👤 **Profil:** Google ile giriş, kullanıcı adı ve kalıcı hesap silme. Silinen hesap yorumlarıyla birlikte kaybolur.
- 🛡️ **Yönetim:** Kullanıcıları listeleme, engelleme ve bir kullanıcının yorumlarını görüp silme.

## Ekranlar

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/aksam.webp" alt="Akşam yemeği"><br><sub><b>Günün menüsü</b><br>Ana yemek, alternatif, çorba, yanında ve gramajlar</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/kahvalti.webp" alt="Kahvaltı"><br><sub><b>Kahvaltı</b><br>Sabah teması, kahvaltılıklar tek bakışta</sub></td>
    <td align="center" width="33%"><img src="docs/screenshots/yorumlar.webp" alt="Puan ve yorumlar"><br><sub><b>Puan ve yorumlar</b><br>Yalnızca günün kendisinde açık</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/kirpma.webp" alt="Fotoğrafı kırpma"><br><sub><b>1. Fotoğrafı kırp</b><br>Çerçeve tabloya daraltılır</sub></td>
    <td align="center"><img src="docs/screenshots/onizleme.webp" alt="Okunan listeyi kontrol"><br><sub><b>2. Kontrol et ve yayınla</b><br>Yanlış okunan gün "Düzenle" ile düzeltilir</sub></td>
    <td align="center"><img src="docs/screenshots/hafta.webp" alt="Haftalık görünüm"><br><sub><b>Hafta</b><br>Bütün günler bir arada</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/masaustu.webp" alt="Masaüstü görünümü" width="90%"><br>
  <sub>Masaüstünde menü ve yorumlar yan yana</sub>
</p>

## Fotoğraf nasıl okunuyor?

```mermaid
flowchart LR
    A["📸 Fotoğraf"] --> B["✂️ Kırpma ve kontrast<br/>(tarayıcıda)"]
    B --> C{"/api/parse<br/>giriş · sınırlar · engel"}
    C --> D["Gemini<br/>flash-lite → flash"]
    D -. "yoğunsa" .-> E["Groq<br/>(yedek)"]
    D --> F["normalizeParsed<br/>tarih · gün · kategori kontrolü"]
    E --> F
    F --> G["👀 Önizleme<br/>kullanıcı düzeltir"]
    G --> H{"saveMenu<br/>küfür/link filtresi<br/>düzenleme sınırı"}
    H --> I[("MongoDB<br/>menus")]
```

1. **Kırpma:** Model, görseli sabit bir piksel bütçesine indiriyor. Bu bütçe duvara değil tabloya harcansın diye kullanıcı fotoğrafı kırpar. Tarayıcı, sütunları ayıran renkleri koruyarak kontrastı açar (`src/lib/image-prep.ts`).
2. **Okuma:** Görsel önce Gemini'ye gider (`GEMINI_MODELS` sırasıyla; bir model yoğunsa sıradakine geçilir), olmazsa Groq'a. Prompt modelden önce başlık satırındaki günleri soldan sağa yazmasını, sonra her sütunu kendi gününe bağlamasını ister (`src/lib/prompt.ts`).
3. **Doğrulama:** `normalizeParsed` (`src/lib/menu-schema.ts`) modelin cevabına güvenmez. Fotoğraf menü değilse, öğün belli değilse, tarih ile gün adı uyuşmuyorsa ya da liste güncel değilse reddeder.
4. **Yayın:** Yalnızca fotoğraftan okunan tarihler yayınlanabilir. Her gün en fazla 3 kalem fotoğraftakinden farklı olabilir; okuma hataları düzeltilebilir ama liste baştan uydurulamaz. Üzerine yazılan eski menüler `menu_history` koleksiyonunda saklanır.

## Kötüye kullanıma karşı

| Koruma | Nerede |
| --- | --- |
| Google ile giriş zorunlu, aynı fotoğraf ikinci kez yayınlanamaz | `src/app/api/parse/route.ts` |
| Kişi başı saatte 8 / günde 20 yükleme, günde 4 yayın; site geneli saatte 120 okuma | `.env` ile ayarlanır |
| 24 saatte 3 "menü değil" fotoğraf yükleyen 24 saat yükleme yapamaz | `src/app/api/parse/route.ts` |
| Yemek adlarında, kullanıcı adlarında ve yorumlarda küfür, link ve @hesap filtresi | `src/lib/abuse.ts` |
| Yönetici paneli: engelleme, kullanıcının yorumlarını görme ve silme | `/admin` |

## Teknoloji

- **Next.js 16** (App Router, Cache Components, Server Actions) · **React 19** · **Tailwind CSS 4**
- **MongoDB 8** (resmi Node sürücüsü)
- **better-auth** ile Google girişi
- **Gemini** (birincil) ve **Groq** (yedek) görsel modelleri
- **Docker Compose** ile kurulum; önünde Nginx Proxy Manager ve Cloudflare

## Kurulum

### Geliştirme

```bash
docker run -d --name yurt-yemek-mongo -p 127.0.0.1:27018:27017 mongo:8
cp .env.example .env.local   # değerleri doldur; MONGODB_URI=mongodb://127.0.0.1:27018
npm install
npm run dev
```

Google OAuth istemcisinde yetkili yönlendirme adresi: `<BETTER_AUTH_URL>/api/auth/callback/google`.

### Sunucu (Docker)

```bash
cp .env.example .env    # doldur
docker compose up -d --build
```

Uygulama `yurt-yemek-app:3000` olarak `proxy-agi` ağına bağlanır; MongoDB (`yurt-yemek-mongo`) yalnızca iç ağdadır.
Nginx Proxy Manager'da `menu.reisub.xyz` → `http://yurt-yemek-app:3000`.

### Ortam değişkenleri

| Değişken | Açıklama |
| --- | --- |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth istemcisi |
| `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | Sitenin adresi ve oturum anahtarı (`openssl rand -base64 32`) |
| `MONGO_USER`, `MONGO_PASSWORD`, `MONGODB_DB` | Veritabanı |
| `GEMINI_API_KEY`, `GEMINI_MODELS` | Birincil okuyucu ve sırayla denenecek modeller |
| `GROQ_API_KEY`, `GROQ_MODEL` | Yedek okuyucu (isteğe bağlı) |
| `ADMIN_EMAILS` | Yönetici hesapları (virgülle) |
| `BANNED_EMAILS` | `.env` üzerinden engellenen hesaplar (yönetim panelinden de engellenebilir) |
| `UPLOADS_PER_HOUR`, `UPLOADS_PER_DAY`, `PUBLISH_PER_DAY`, `PARSE_GLOBAL_PER_HOUR` | Yükleme sınırları |
| `ALLOW_ANY_MENU_DATE` | `true` ise eski/ileri tarihli listeler de kabul edilir (test için) |

## Yedekleme

`scripts/backup-mongo.sh` veritabanının sıkıştırılmış yedeğini `/root/backups/yurt-yemek/` altına alır, bütünlüğünü doğrular ve 14 günden eskileri siler.
Sunucuda `/etc/cron.d/yurt-yemek-backup` ile her gece 03:17 UTC'de (06:17 TR) çalışır; çıktısı `/var/log/yurt-yemek-backup.log`.

```bash
./scripts/backup-mongo.sh                     # elle yedek al
tail /var/log/yurt-yemek-backup.log           # son gece yedekleri
```

Geri yükleme (**mevcut veriyi yedektekiyle değiştirir**):

```bash
set -a; . ./.env; set +a
docker exec -i yurt-yemek-mongo mongorestore --archive --gzip --drop \
  -u "$MONGO_USER" -p "$MONGO_PASSWORD" --authenticationDatabase admin \
  < /root/backups/yurt-yemek/yurt-yemek_TARIH.archive.gz
```

> Yedekler sunucuyla aynı diskte durur: veri silinmesine ya da bozulmasına karşı korur, diskin tamamen kaybına karşı korumaz.

## Proje yapısı

```
src/
├── app/
│   ├── page.tsx              # günün menüsü, puan, yorumlar
│   ├── hafta/                # haftalık görünüm
│   ├── ekle/                 # fotoğraf yükleme
│   ├── profil/               # kullanıcı adı, hesap silme
│   ├── admin/                # kullanıcılar, engelleme, yorumlar
│   ├── api/parse/route.ts    # fotoğrafı okuma ucu
│   ├── actions.ts            # yorum, puan, menü yayınlama
│   └── account-actions.ts    # profil ve yönetim işlemleri
├── components/               # kartlar, kırpma, önizleme, menüler
└── lib/
    ├── gemini.ts · groq.ts   # görsel model istemcileri
    ├── prompt.ts             # modele giden talimat
    ├── menu-schema.ts        # model cevabının doğrulanması
    ├── image-prep.ts         # tarayıcıda kırpma ve kontrast
    ├── abuse.ts              # küfür/link filtresi, düzenleme sınırı
    └── auth.ts · db.ts       # oturum ve veritabanı
scripts/backup-mongo.sh       # gece yedeği
```

## Lisans

[MIT](LICENSE) © 2026 Yusuf Enes

---

<sub>Ekran görüntüleri örnek verilerle alınmıştır; menü fotoğrafındaki imzalar bulanıklaştırılmıştır. Menüler öğrencilerin yüklediği fotoğraflardan okunur; resmî kaynak değildir.</sub>
