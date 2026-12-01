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

1. Tarayıcı fotoğrafı en fazla 2048 px'e küçültür (≤ 3,3 MB JPEG).
2. `/api/parse`: giriş, saatlik yükleme sınırı ve aynı fotoğrafın tekrar yüklenmesi kontrol edilir; görüntü Groq'a JSON modunda gönderilir.
3. `normalizeParsed` (`src/lib/menu-schema.ts`) modelin cevabına güvenmez, şu durumlarda reddeder:
   `is_menu` false; öğün kahvaltı ya da akşam değil; hiç geçerli gün okunamadı; tarih ile gün adı uyuşmuyor; tarihler iki haftadan geniş; liste güncel değil (`ALLOW_ANY_MENU_DATE=true` ile kapatılır).
4. Kullanıcı önizlemede düzeltir ve yayınlar. Yalnızca fotoğraftan okunan tarihler yayınlanabilir; üzerine yazılan eski menüler `menu_history` koleksiyonunda saklanır.

## Sunucuya kurulum (Docker)

```bash
cp .env.example .env    # doldur
docker compose up -d --build
```

Uygulama `yurt-yemek-app:3000` olarak `proxy-agi` ağına bağlanır; MongoDB (`yurt-yemek-mongo`) yalnızca iç ağdadır.
Nginx Proxy Manager'da `menu.reisub.xyz` → `http://yurt-yemek-app:3000`.
