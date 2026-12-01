// Yemek listesi fotoğrafını modele göndermeden önce tarayıcıda hazırlar:
// kullanıcının seçtiği tablo bölgesini kırpar ve kontrastı açar.
// Model görseli sabit bir piksel bütçesine indiriyor; bu bütçe duvara değil tabloya gitsin diye.

/** Görselin kesirleri (0–1) cinsinden kırpma dikdörtgeni. */
export type CropRect = { x: number; y: number; w: number; h: number };

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

/** Kırpılmış görselin uzun kenarı en fazla bu kadar olur. */
const MAX_SIDE = 2400;
/** Toplam piksel sınırı; modelin görsel bütçesinden fazlası zaten küçültülür. */
const MAX_PIXELS = 3_200_000;
const MAX_BYTES = 3.3 * 1024 * 1024;

export function clampCrop(c: CropRect): CropRect {
  const x = Math.min(Math.max(c.x, 0), 1);
  const y = Math.min(Math.max(c.y, 0), 1);
  return { x, y, w: Math.min(Math.max(c.w, 0.05), 1 - x), h: Math.min(Math.max(c.h, 0.05), 1 - y) };
}

/**
 * Parlaklığın %1–%99 aralığına göre kontrast germe (yerinde).
 * Renk korunur: tablolarda sütunlar çoğu zaman turuncu/mavi zeminle ayrılıyor
 * ve model bu ipucuyla hücreleri doğru güne bağlıyor.
 */
export function enhance(img: Pick<ImageData, "data">): void {
  const px = img.data;
  const n = px.length / 4;
  const hist = new Uint32Array(256);
  for (let p = 0; p < px.length; p += 4) {
    hist[Math.round((px[p] * 299 + px[p + 1] * 587 + px[p + 2] * 114) / 1000)]++;
  }
  const pct = (q: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= n * q) return v;
    return 255;
  };
  const lo = pct(0.01);
  const hi = Math.max(pct(0.99), lo + 1);
  const scale = 255 / (hi - lo);
  for (let p = 0; p < px.length; p += 4) {
    px[p] = (px[p] - lo) * scale;
    px[p + 1] = (px[p + 1] - lo) * scale;
    px[p + 2] = (px[p + 2] - lo) * scale;
  }
}

export async function prepareMenuImage(file: Blob, crop: CropRect = FULL_CROP): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const c = clampCrop(crop);
    const sx = Math.round(c.x * bmp.width);
    const sy = Math.round(c.y * bmp.height);
    const sw = Math.max(1, Math.round(c.w * bmp.width));
    const sh = Math.max(1, Math.round(c.h * bmp.height));
    const scale = Math.min(1, MAX_SIDE / Math.max(sw, sh), Math.sqrt(MAX_PIXELS / (sw * sh)));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * scale);
    canvas.height = Math.round(sh * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    enhance(data);
    ctx.putImageData(data, 0, 0);

    for (const q of [0.92, 0.85, 0.75, 0.6]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
    throw new Error("Fotoğraf küçültülemedi.");
  } finally {
    bmp.close();
  }
}
