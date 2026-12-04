# Mobil API

Taban adres: `https://menu.reisub.xyz`. Bütün gövdeler JSON. Tarih biçimi `YYYY-MM-DD`, saat dilimi `Europe/Istanbul`, öğün `kahvalti` ya da `aksam`.

## Kimlik doğrulama

1. Uygulama, Google ile girişte (Android: Credential Manager / `google_sign_in`) **serverClientId** olarak sitenin web istemci kimliğini kullanır ve bir **ID token** alır.
2. Token sunucuya gönderilir:

   ```http
   POST /api/auth/sign-in/social
   Content-Type: application/json

   { "provider": "google", "idToken": { "token": "<Google ID token>" } }
   ```

3. Cevabın **`set-auth-token`** başlığı oturum token'ıdır; güvenli depoda saklanır. Bundan sonraki her istekte:

   ```http
   Authorization: Bearer <set-auth-token değeri>
   ```

4. Çıkış: `POST /api/auth/sign-out` (aynı başlıkla). Oturum 60 gün geçerlidir; `401` gelirse token silinip tekrar giriş istenir.

Geçersiz ya da süresi dolmuş Google token'ı: `401 {"code":"INVALID_TOKEN"}`.

## Hata biçimi

```json
{ "ok": false, "error": "Kullanıcıya gösterilebilecek Türkçe mesaj" }
```

| Durum | Anlamı |
| --- | --- |
| 400 | Geçersiz istek ya da kural ihlali (ör. geçmiş güne yorum, küfür) |
| 401 | Giriş gerekli / token geçersiz |
| 403 | Hesap engelli |
| 404 | Kayıt bulunamadı |
| 429 | Sınır (15 sn'de bir yorum, saatlik/günlük yükleme sınırları) |

## Uçlar

### Herkese açık

| Yöntem | Adres | Açıklama |
| --- | --- | --- |
| GET | `/api/menu?date=&days=1..14` | Günlere göre menüler (widget için). `currentMeal`: İstanbul saatiyle 12:00'den önce `kahvalti`. |
| GET | `/api/v1/day?date=&meal=` | Bir günün bir öğünü: `menu`, `rating {avg,count,mine,open}`, `comments[]` (her birinde `canDelete`), `canComment`, `canRate`, `signedIn`. Token gönderilirse `mine` ve `canDelete` kişiye göre dolar. |
| POST | `/api/visit` | `{ "d": "<cihaz kimliği, 16-64 karakter [A-Za-z0-9_-]>" }`, günde bir kez; token varsa cihaz hesaba bağlanır. |

### Giriş gerekli (`Authorization: Bearer …`)

| Yöntem | Adres | Gövde | Cevap |
| --- | --- | --- | --- |
| GET | `/api/v1/me` | | `user {id,name,googleName,username,image,isAdmin,isBanned}`, `stats {comments,published}` |
| PATCH | `/api/v1/me` | `{ "username": "yusuf.enes" }` | 3–20 karakter, harf/rakam/`_`/`.` |
| DELETE | `/api/v1/me` | `{ "confirm": "SİL" }` | Hesap ve yorumlar kalıcı silinir, token geçersiz olur |
| POST | `/api/v1/comments` | `{ "date", "meal", "text" }` | `201`. Yalnızca bugüne, 2–500 karakter |
| DELETE | `/api/v1/comments/{id}` | | Sahibi ya da yönetici |
| PUT | `/api/v1/ratings` | `{ "date", "meal", "value": 1-5 }` | `rating {avg,count,mine}`. Yalnızca bugüne |
| POST | `/api/parse` | `multipart/form-data`, alan `image` (JPEG/PNG/WebP, ≤ 3,5 MB) | `{ uploadId, meal, title, days[], existing[] }`: okunan liste |
| POST | `/api/v1/menus` | `{ "uploadId", "meal", "days": [{ "date", "kcal", "items": [{ "category", "name", "gram" }] }] }` | `201 { firstDate }`: düzeltilmiş listeyi yayınlar |

### Fotoğraftan liste ekleme akışı

1. Kullanıcı fotoğraf çeker ya da seçer, **tabloya göre kırpar** (model görseli sabit bir piksel bütçesine indirdiği için kırpmak doğruluğu çok artırır). Uzun kenar ≤ 2400 px, JPEG kalite ~0,9, ≤ 3,3 MB.
2. `POST /api/parse` → okunan günler. `existing` içindeki tarihlerde zaten liste var; yayınlanırsa yerine geçer.
3. Kullanıcı günleri kontrol eder, gerekirse düzeltir (ad, kategori, gramaj; günü çıkarma). Her gün en fazla 3 kalem fotoğraftakinden farklı olabilir.
4. `POST /api/v1/menus`.

Kategoriler: `corba`, `ana_yemek`, `alternatif`, `yardimci` ("Yanında"), `ek`, `kahvalti` ("Kahvaltılık"), `icecek`, `diger` ("Ayrıca").
