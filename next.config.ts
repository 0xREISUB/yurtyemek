import type { NextConfig } from "next";

// Bütün sayfalara eklenen güvenlik başlıkları.
const securityHeaders = [
  // Site başka bir sitenin içine gömülemesin (tıklama tuzağı).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // Tarayıcı dosya türünü tahmin etmesin.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Başka sitelere tam adres değil yalnızca alan adı gitsin.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera yalnızca bu site için; mikrofon, konum, ödeme kapalı.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  // Bir kez HTTPS ile gelen tarayıcı bir yıl boyunca hep HTTPS kullansın.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  // "x-powered-by: Next.js" ile kullanılan yazılımı ele vermesin.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
