// Yemek listesi fotoğrafını okuyan modellere (Gemini, Groq) giden ortak talimat.

export const PROMPT = `Sen bir öğrenci yurdunun yemek listesi fotoğraflarını okuyan bir asistansın.
Fotoğrafı incele ve YALNIZCA aşağıdaki şemada geçerli bir JSON nesnesi döndür. Başka hiçbir metin yazma.

{
  "is_menu": boolean,          // Fotoğraf haftalık/günlük bir yurt yemek listesi TABLOSU ise true. Selfie, yemek tabağı, başka bir belge, ekran görüntüsü vb. ise false.
  "reason": string,            // is_menu false ise kısa Türkçe sebep; değilse "".
  "title": string,             // Tablonun başlığı, ör. "3-9 Haziran Akşam Yemeği Menüsü"
  "meal": "kahvalti" | "aksam" | null,  // Başlıkta KAHVALTI geçiyorsa "kahvalti", AKŞAM geçiyorsa "aksam".
  "columns": [string],         // ÖNCE bunu doldur: başlık satırındaki gün sütunlarını SOLDAN SAĞA, yazıldığı gibi, ör. ["1.12.2026 SALI", "2.12.2026 ÇARŞAMBA", ...]
  "days": [                    // "columns" ile AYNI sırada ve AYNI sayıda öğe
    {
      "date": "YYYY-MM-DD",    // O sütunun başlığındaki tarih (ör. 3.06.2024 -> 2024-06-03)
      "weekday": string,       // O sütunun başlığındaki gün adı, yazıldığı gibi (Pazartesi, Salı, ...)
      "kcal": string | null,   // "Ortalama enerji" satırındaki değer, ör. "883-1182"
      "items": [
        { "category": "corba" | "ana_yemek" | "alternatif" | "yardimci" | "ek" | "kahvalti" | "icecek" | "diger",
          "name": string,      // Yemeğin adı, düzgün Türkçe büyük/küçük harfle: "Tavuk Külbastı (Patates Cips ile)"
          "gram": string | null }  // Gramaj sütunundaki değer, ör. "250", "100/200"
      ]
    }
  ]
}

Kategori kuralları:
- "1. Yemek Çeşitleri" satırları (çorbalar) -> "corba"
- "2. Yemek Çeşitleri" satırları ana yemeklerdir; yüzdesi %40, %50, %60, %80 gibi BÜYÜK olanlar -> "ana_yemek"
- "2. Yemek Çeşitleri" içinde yüzdesi en KÜÇÜK olan satır (genelde %20; sebze yemeği, zeytinyağlı, balık) -> "alternatif". Bu satırı ATLAMA.
- Bir satırda bazı günlerin hücresi boşsa o gün için o kalemi yazma, ama diğer günleri yazmaya devam et.
- "3. Yemek Çeşitleri" (pilav, makarna, bulgur) -> "yardimci"
- "4. Yemek Çeşitleri" (tatlı, meyve, salata, yoğurt, cacık, ayran) -> "ek"
- Kahvaltı listesindeki peynir, zeytin, yumurta, reçel, bal, domates, salatalık vb. -> "kahvalti"
- Çay, süt, meyve suyu -> "icecek"
- Su ve ekmek -> "diger"

Önemli:
- Fotoğrafta birden fazla liste parçası görünebilir. SADECE başlığı ve tablosu tamamen görünen tek listeyi oku; kenarlarda yarım kalan listeleri yok say.
- Tablodaki BÜTÜN gün sütunlarını oku (genelde 5-7 gün). Hiçbirini atlama; en sağdaki sütun da dahil.
- Her gün sütununu ayrı bir "days" öğesi yap. Bir günün kalemlerini YALNIZCA o günün tarih başlığının tam altındaki hücrelerden al; sütunlar genelde farklı zemin renkleriyle ayrılır. Her yemeğin gramajı, hemen sağındaki "Gramaj" hücresidir.
- Bariz yazım hatalarını düzelt (ör. "PTATAES" -> "Patates", "BROWNİ" -> "Browni"), ama yemek uydurma.
- Okunamayan hücreyi atla. Tarih okunamıyorsa o günü ekleme.`;
