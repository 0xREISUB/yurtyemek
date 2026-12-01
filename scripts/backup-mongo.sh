#!/usr/bin/env bash
# MongoDB veritabanının sıkıştırılmış yedeğini alır; 14 günden eski yedekleri siler.
# Cron ile her gece çalışır (/etc/cron.d/yurt-yemek-backup). Elle: ./scripts/backup-mongo.sh
#
# Geri yükleme (DİKKAT: mevcut veriyi yedektekiyle değiştirir):
#   docker exec -i yurt-yemek-mongo mongorestore --archive --gzip --drop \
#     -u "$MONGO_USER" -p "$MONGO_PASSWORD" --authenticationDatabase admin < YEDEK.archive.gz
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-/root/backups/yurt-yemek}"
KEEP_DAYS="${KEEP_DAYS:-14}"
CONTAINER="yurt-yemek-mongo"

# .env'den yalnızca gereken değişkenleri oku (satır sonu yorumlarını at).
env_get() { grep -E "^$1=" "$APP_DIR/.env" | head -1 | cut -d= -f2- | sed -E 's/[[:space:]]+#.*$//; s/^"//; s/"$//'; }
MONGO_USER="$(env_get MONGO_USER)"
MONGO_PASSWORD="$(env_get MONGO_PASSWORD)"
MONGODB_DB="$(env_get MONGODB_DB)"
MONGODB_DB="${MONGODB_DB:-yurt_yemek}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
OUT="$BACKUP_DIR/yurt-yemek_$(date +%Y-%m-%d_%H%M).archive.gz"
TMP="$OUT.partial"

docker exec "$CONTAINER" mongodump --quiet --archive --gzip --db "$MONGODB_DB" \
  -u "$MONGO_USER" -p "$MONGO_PASSWORD" --authenticationDatabase admin > "$TMP"

# Boş ya da bozuk dosyayı yedek sayma.
if [ ! -s "$TMP" ] || ! gzip -t "$TMP" 2>/dev/null; then
  rm -f "$TMP"
  echo "$(date -Is) HATA: yedek boş ya da bozuk" >&2
  exit 1
fi
mv "$TMP" "$OUT"
chmod 600 "$OUT"

find "$BACKUP_DIR" -name 'yurt-yemek_*.archive.gz' -mtime +"$KEEP_DAYS" -delete
echo "$(date -Is) tamam: $OUT ($(du -h "$OUT" | cut -f1)), toplam $(ls "$BACKUP_DIR"/yurt-yemek_*.archive.gz | wc -l) yedek"
