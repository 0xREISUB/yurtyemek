import Link from "next/link";

export const metadata = { title: "Gizlilik ve kullanım koşulları" };

function Section({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-2 space-y-2 leading-relaxed text-ink-soft">{children}</div>
    </section>
  );
}

export default function Page() {
  return (
    <main className="pb-safe mx-auto max-w-xl px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <Link href="/" className="font-display text-[1.2rem] font-bold tracking-tight">
        Yurtta ne var?
      </Link>
      <h1 className="mt-6 font-display text-[clamp(2.2rem,9vw,3.2rem)] leading-[0.95] font-extrabold tracking-[-0.04em]">
        Gizlilik ve kullanım koşulları
      </h1>
      <p className="mt-2 text-sm text-ink-faint">Son güncelleme: 1 Aralık 2026</p>

      <div className="glass glass-sheen mt-6 rounded-[2rem] p-6">
        <div className="relative z-10 space-y-7">
          <Section title="Hangi bilgileri topluyoruz?">
            <p>Google ile giriş yaptığında Google hesabındaki adın, e-posta adresin ve profil fotoğrafın.</p>
            <p>Yazdığın yorumlar, verdiğin puanlar ve yüklediğin yemek listesi fotoğrafları.</p>
          </Section>

          <Section title="Bu bilgileri ne için kullanıyoruz?">
            <p>Adın ve profil fotoğrafın yazdığın yorumların ve eklediğin listelerin yanında görünür. E-posta adresin kimseye gösterilmez.</p>
            <p>
              Yüklediğin fotoğraf, içindeki yemek listesini okumak için Google&apos;ın Gemini yapay zekâ servisine (o an
              ulaşılamazsa yedek olarak Groq&apos;a) gönderilir. Bu servislerin ücretsiz sürümünde Google, gönderilen içeriği kendi
              ürünlerini geliştirmek için kullanabilir; bu yüzden fotoğrafta kişisel bilgi olmamasına dikkat et. Fotoğraf, kötüye
              kullanımı önlemek ve hatalı okumaları düzeltebilmek için sunucumuzda saklanır.
            </p>
          </Section>

          <Section title="Kimlerle paylaşıyoruz?">
            <p>
              Bilgilerini satmıyoruz ve reklam için kullanmıyoruz. Yalnızca giriş ve fotoğraf okuma için Google ile (yedek okuyucu olarak Groq ile), bu
              işler için gereken kadarını paylaşıyoruz.
            </p>
          </Section>

          <Section title="Ziyaretçi sayımı">
            <p>
              Siteyi günde kaç kişinin kullandığını saymak için tarayıcın rastgele bir cihaz kimliği üretip kendi
              hafızasında (localStorage) saklar ve sayfa açılınca bunu gönderir. Giriş yaptığında bu kimlik hesabına
              bağlanır; böylece aynı hesapla girdiğin telefon ve bilgisayar tek kişi sayılır. IP adresin kullanılmaz;
              kimlik yalnızca sayım için kullanılır, reklam ya da izleme için kullanılmaz. Yöneticiler yalnızca günlük
              toplam sayıları görür. Hesabını silince cihaz bağlantıların da silinir; tarayıcı verini silerek kimliği
              istediğin zaman sıfırlayabilirsin.
            </p>
          </Section>

          <Section title="Çerezler">
            <p>
              Yalnızca giriş yapmış kalman için bir oturum çerezi kullanıyoruz. Takip ya da reklam çerezi yok. Ziyaretçi
              sayımı için tarayıcının hafızasında yukarıda anlatılan cihaz kimliği tutulur.
            </p>
          </Section>

          <Section title="Verilerini silme">
            <p>
              Yorumlarını istediğin zaman kendin silebilirsin. Hesabını da Profil sayfasından kendin kalıcı olarak
              silebilirsin: hesabın, bütün yorumların, puanların ve yüklediğin fotoğraflar hemen silinir. Yayınladığın
              menüler herkesin kullandığı listeler olduğu için kalır, ama adın kaldırılır.
            </p>
          </Section>

          <Section id="kosullar" title="Kullanım koşulları">
            <p>
              Menüler öğrencilerin yüklediği fotoğraflardan okunur; resmî kaynak değildir ve hatalı olabilir. Kesin bilgi için
              yemekhanedeki listeye bak.
            </p>
            <p>
              Hakaret, spam, kişisel bilgi paylaşımı ve yemek listesiyle ilgisi olmayan fotoğraflar yasaktır. Yöneticiler bu
              içerikleri ve kuralları çiğneyen hesapları uyarmadan kaldırabilir.
            </p>
            <p>Hizmet ücretsizdir ve olduğu gibi sunulur; kesintisiz çalışacağı garanti edilmez.</p>
          </Section>
        </div>
      </div>
    </main>
  );
}
