import type { VisitStats } from "@/lib/visits";

const fmtDay = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
const fmtNum = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[1.3rem] p-3.5" style={{ background: "rgb(255 255 255 / 0.08)" }}>
      <p className="text-[0.75rem] font-semibold text-ink-faint">{label}</p>
      <p className="mt-0.5 font-display text-[1.9rem] leading-none font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-[0.72rem] text-ink-faint">{hint}</p>}
    </div>
  );
}

/** Yönetim paneli: kaç kişinin kullandığı (tekil ziyaretçi) ve kayıtlı kullanıcı sayısı. */
export function AdminStats({ stats, users }: { stats: VisitStats; users: number }) {
  const max = Math.max(1, ...stats.days.map((d) => d.total));
  const last = stats.days.length - 1;

  return (
    <section className="glass glass-sheen rounded-[2rem] p-5">
      <div className="relative z-10">
        <h2 className="font-display text-xl font-bold tracking-tight">Kaç kişi kullanıyor?</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Günlük tekil kişi. Aynı hesapla girilen cihazlar tek kişi sayılır; yöneticiler sayılmaz.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="Bugün" value={fmtNum(stats.today.total)} hint={`${stats.today.users} üye · ${stats.today.guests} misafir`} />
          <Tile label="Dün" value={fmtNum(stats.yesterday.total)} hint={`${stats.yesterday.users} üye · ${stats.yesterday.guests} misafir`} />
          <Tile label="7 gün ortalaması" value={fmtNum(stats.avg7)} hint="kişi / gün" />
          <Tile label="Kayıtlı kullanıcı" value={fmtNum(users)} hint="Google ile giriş" />
        </div>

        <figure className="mt-5">
          <figcaption className="text-[0.8rem] font-semibold text-ink-soft">Son 14 gün</figcaption>
          <div className="mt-3 flex h-32 items-end gap-[3px] border-b" style={{ borderColor: "var(--glass-hair)" }}>
            {stats.days.map((d, i) => {
              const h = d.total === 0 ? 0 : Math.max(4, Math.round((d.total / max) * 100));
              return (
                <div
                  key={d.date}
                  className="group relative flex h-full flex-1 items-end"
                  tabIndex={0}
                  aria-label={`${fmtDay(d.date)}: ${d.total} kişi (${d.users} üye, ${d.guests} misafir)`}
                >
                  <div className="relative w-full" style={{ height: `${h}%` }}>
                    <div
                      className="h-full w-full rounded-t-[4px] transition-opacity group-hover:opacity-80"
                      style={{ background: "var(--accent)", opacity: i === last ? 1 : 0.55 }}
                    />
                    {i === last && d.total > 0 && (
                      <span className="absolute inset-x-[-8px] bottom-full mb-0.5 text-center text-[0.72rem] font-semibold tabular-nums">
                        {d.total}
                      </span>
                    )}
                  </div>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-6 hidden -translate-x-1/2 rounded-lg px-2 py-1 text-[0.72rem] whitespace-nowrap group-hover:block group-focus:block"
                    style={{ background: "var(--ink)", color: "var(--accent-ink)" }}
                  >
                    {fmtDay(d.date)} · <b className="tabular-nums">{d.total}</b> kişi · {d.users} üye, {d.guests} misafir
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-[0.7rem] text-ink-faint tabular-nums">
            <span>{fmtDay(stats.days[0].date)}</span>
            <span>{fmtDay(stats.days[7].date)}</span>
            <span>bugün</span>
          </div>
        </figure>

        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-ink-soft">Tablo olarak gör</summary>
          <table className="mt-2 w-full text-left tabular-nums">
            <thead className="text-ink-faint">
              <tr>
                <th className="py-1 font-semibold">Gün</th>
                <th className="py-1 text-right font-semibold">Kişi</th>
                <th className="py-1 text-right font-semibold">Üye</th>
                <th className="py-1 text-right font-semibold">Misafir</th>
              </tr>
            </thead>
            <tbody>
              {[...stats.days].reverse().map((d) => (
                <tr key={d.date} className="border-t" style={{ borderColor: "var(--glass-hair)" }}>
                  <td className="py-1">{fmtDay(d.date)}</td>
                  <td className="py-1 text-right">{d.total}</td>
                  <td className="py-1 text-right">{d.users}</td>
                  <td className="py-1 text-right">{d.guests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </section>
  );
}
