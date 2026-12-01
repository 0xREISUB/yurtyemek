# Yurtta ne var?

Yurdun günlük kahvaltı ve akşam yemeği listesi. Öğrenciler günün menüsünü görür, puan verir, yorum yazar. Liste yoksa yemekhanedeki haftalık listenin fotoğrafını çeker; Groq'taki görsel model tabloyu okur, günlere ayırır ve kontrol edildikten sonra yayınlanır.

## Yığın

- Next.js 16 (App Router, Cache Components), Tailwind 4
- MongoDB (resmi sürücü)
- better-auth ile Google girişi
- Groq vision (`qwen/qwen3.8-27b`, `GROQ_MODEL` ile değiştirilebilir)

## Geliştirme

```bash
docker run -d --name yurt-yemek-mongo -p 127.0.0.1:27018:27017 mongo:8
cp .env.example .env.local   # değerleri doldur, MONGODB_URI=mongodb://127.0.0.1:27018
npm install
npm run dev
```

Google OAuth istemcisinde yetkili yönlendirme URI'si: `<BETTER_AUTH_URL>/api/auth/callback/google`.

## Fotoğraf nasıl doğrulanıyor?

1. Kullanıcı fotoğrafı tabloya göre kırpar; tarayıcı kırpılan bölgenin kontrastını açar (`src/lib/image-prep.ts`, ≤ 3,3 MB JPEG).
2. `/api/parse`: giriş, engel, saatlik/günlük/site geneli yükleme sınırları, uygunsuz fotoğraf cezası ve aynı fotoğrafın tekrar yüklenmesi kontrol edilir; görüntü Gemini'ye (`GEMINI_MODELS` sırasıyla, yoğunsa sıradaki), olmazsa Groq'a gönderilir.
3. `normalizeParsed` (`src/lib/menu-schema.ts`) modelin cevabına güvenmez, şu durumlarda reddeder:
   `is_menu` false; öğün kahvaltı ya da akşam değil; hiç geçerli gün okunamadı; tarih ile gün adı uyuşmuyor; tarihler iki haftadan geniş; liste güncel değil (`ALLOW_ANY_MENU_DATE=true` ile kapatılır).
4. Kullanıcı önizlemede düzeltir ve yayınlar. Yalnızca fotoğraftan okunan tarihler yayınlanabilir; her gün en fazla 3 kalem fotoğraftakinden farklı olabilir, küfür/link içeren ad yayınlanamaz (`src/lib/abuse.ts`). Üzerine yazılan eski menüler `menu_history` koleksiyonunda saklanır.

## Sunucuya kurulum (Docker)

```bash
cp .env.example .env    # doldur
docker compose up -d --build
```

Uygulama `yurt-yemek-app:3000` olarak `proxy-agi` ağına bağlanır; MongoDB (`yurt-yemek-mongo`) yalnızca iç ağdadır.
Nginx Proxy Manager'da `menu.reisub.xyz` → `http://yurt-yemek-app:3000`.

## Yedekleme

`scripts/backup-mongo.sh` veritabanının sıkıştırılmış yedeğini `/root/backups/yurt-yemek/` altına alır ve 14 günden eskileri siler.
`/etc/cron.d/yurt-yemek-backup` ile her gece 03:17 UTC'de (06:17 TR) çalışır; çıktısı `/var/log/yurt-yemek-backup.log`.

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

Yedekler aynı diskte durur: veri silinmesine ya da bozulmasına karşı korur, diskin tamamen kaybına karşı korumaz.
