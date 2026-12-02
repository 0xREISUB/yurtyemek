import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { TabBar, TabBarView } from "@/components/tab-bar";
import { VisitBeacon } from "@/components/visit-beacon";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
});

const body = Figtree({
  variable: "--font-figtree",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: { default: "Yurtta ne var?", template: "%s · Yurtta ne var?" },
  description: "Yurdun günlük kahvaltı ve akşam yemeği listesi, puanlar ve yorumlar.",
  appleWebApp: { capable: true, title: "Yurtta ne var?", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6c79a",
};

// İlk boyamadan önce gökyüzünü doğru öğüne ayarlar: URL'deki ?m=, yoksa İstanbul saati.
const MEAL_SCRIPT = `(function(){try{var m=new URLSearchParams(location.search).get("m");if(m!=="kahvalti"&&m!=="aksam"){var p=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());var h=+p.find(function(x){return x.type==="hour"}).value,mi=+p.find(function(x){return x.type==="minute"}).value;m=h*60+mi<720?"kahvalti":"aksam"}document.documentElement.dataset.meal=m}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-meal="kahvalti"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} antialiased`}
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: MEAL_SCRIPT }} />
        <div className="sky" aria-hidden>
          {/* Her sahne kendi lekelerini ve güneşini taşır; öğün değişince yalnızca katmanların
              saydamlığı değişir (ekran kartında, yeniden boyamadan) — telefonda takılmasın diye. */}
          <div className="sky-layer sky-morning">
            <div className="haze haze-a" />
            <div className="haze haze-b" />
            <div className="orb" />
          </div>
          <div className="sky-layer sky-evening">
            <div className="haze haze-a" />
            <div className="haze haze-b" />
            <div className="orb" />
          </div>
          <div className="grain" />
        </div>
        <div className="relative z-10 min-h-dvh">{children}</div>
        <VisitBeacon />
        <Suspense fallback={<TabBarView pathname={null} />}>
          <TabBar />
        </Suspense>
      </body>
    </html>
  );
}
