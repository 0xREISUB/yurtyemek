"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveMenu } from "@/app/actions";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  MEALS,
  MEAL_LABEL,
  WEEKDAYS,
  formatDayMonth,
  formatGram,
  todayIso,
  weekdayIndex,
  type DayMenu,
  type Meal,
} from "@/lib/menu";
import { FULL_CROP, prepareMenuImage, type CropRect } from "@/lib/image-prep";
import { CameraIcon, CloseIcon, ImageIcon, PlusIcon } from "./icons";
import { CropBox } from "./crop-box";

type Parsed = {
  uploadId: string;
  meal: Meal;
  title: string | null;
  days: DayMenu[];
  existing: string[];
};

type State =
  | { step: "pick" }
  | { step: "crop"; file: File; preview: string }
  | { step: "reading"; preview: string }
  | { step: "failed"; preview: string | null; error: string }
  | { step: "review"; preview: string; data: Parsed };

export function UploadFlow() {
  const [state, setState] = useState<State>({ step: "pick" });
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  // Önizleme URL'lerini temizle
  const preview = state.step === "pick" ? null : state.preview;
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setState({ step: "crop", file, preview: URL.createObjectURL(file) });
  };

  const read = async (file: File, crop: CropRect) => {
    let blob: Blob;
    try {
      blob = await prepareMenuImage(file, crop);
    } catch {
      setState({ step: "failed", preview: null, error: "Bu dosya açılamadı. JPEG ya da PNG bir fotoğraf seç." });
      return;
    }
    const url = URL.createObjectURL(blob);
    setState({ step: "reading", preview: url });

    const form = new FormData();
    form.append("image", blob, "liste.jpg");
    try {
      const res = await fetch("/api/parse", { method: "POST", body: form });
      const json = await res.json();
      if (!json.ok) {
        setState({ step: "failed", preview: url, error: json.error ?? "Fotoğraf okunamadı." });
        return;
      }
      document.documentElement.dataset.meal = json.meal;
      setState({ step: "review", preview: url, data: json as Parsed });
    } catch {
      setState({ step: "failed", preview: url, error: "Bağlantı koptu. Tekrar dene." });
    }
  };

  const inputs = (
    <>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ""; }} />
    </>
  );

  if (state.step === "pick" || state.step === "failed") {
    return (
      <div className="space-y-4">
        {inputs}
        {state.step === "failed" && (
          <div className="glass rounded-[1.8rem] p-5" role="alert">
            <div className="relative z-10 flex gap-4">
              {state.preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={state.preview} alt="" className="h-24 w-20 shrink-0 rounded-2xl object-cover" />
              )}
              <div>
                <p className="font-display text-lg font-bold tracking-tight">Liste kabul edilmedi</p>
                <p className="mt-1 text-ink-soft">{state.error}</p>
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="glass glass-sheen group block w-full rounded-[2.2rem] px-6 py-12 text-center"
        >
          <span className="relative z-10 flex flex-col items-center">
            <span className="btn-accent grid size-20 place-items-center rounded-full transition-[scale] duration-300 group-active:scale-90">
              <CameraIcon className="size-9" />
            </span>
            <span className="mt-5 font-display text-2xl font-bold tracking-tight">
              {state.step === "failed" ? "Tekrar çek" : "Listenin fotoğrafını çek"}
            </span>
            <span className="mt-1.5 max-w-[32ch] text-ink-soft">
              Tablonun tamamı ve başlığı kadrajda olsun, telefonu düz tut, parlamadan kaçın.
            </span>
          </span>
        </button>
        <button type="button" onClick={() => galleryRef.current?.click()} className="btn glass glass-thin w-full">
          <ImageIcon className="size-5" />
          Galeriden seç
        </button>
      </div>
    );
  }

  if (state.step === "crop") {
    return (
      <CropStep
        src={state.preview}
        onCancel={() => setState({ step: "pick" })}
        onConfirm={(crop) => read(state.file, crop)}
      />
    );
  }

  if (state.step === "reading") {
    return (
      <div className="glass rounded-[2.2rem] p-3" aria-live="polite">
        <div className="relative z-10 overflow-hidden rounded-[1.7rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.preview} alt="Yüklenen liste" className="max-h-[60vh] w-full object-cover opacity-90" />
          <div className="scan-beam" />
        </div>
        <p className="relative z-10 px-3 pt-4 pb-2 text-center font-semibold">Liste okunuyor, günler ayrılıyor…</p>
      </div>
    );
  }

  return <Review key={state.data.uploadId} data={state.data} preview={state.preview} onRestart={() => setState({ step: "pick" })} />;
}

function CropStep({ src, onCancel, onConfirm }: { src: string; onCancel: () => void; onConfirm: (crop: CropRect) => void }) {
  const [crop, setCrop] = useState<CropRect>(FULL_CROP);
  return (
    <div className="space-y-4">
      <div className="glass rounded-[2.2rem] p-3">
        <div className="relative z-10">
          <CropBox src={src} crop={crop} onChange={setCrop} />
          <p className="px-3 pt-4 pb-2 text-center text-ink-soft">
            Köşeleri sürükleyip çerçeveyi <b className="text-ink">tabloya ve başlığına</b> daralt. Duvar ve boşluk ne kadar azsa liste o kadar doğru okunur.
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="btn glass flex-1">
          Vazgeç
        </button>
        <button type="button" onClick={() => onConfirm(crop)} className="btn btn-accent flex-[2]">
          Listeyi oku
        </button>
      </div>
    </div>
  );
}

function Review({ data, preview, onRestart }: { data: Parsed; preview: string; onRestart: () => void }) {
  const router = useRouter();
  const [meal, setMeal] = useState<Meal>(data.meal);
  const [days, setDays] = useState<DayMenu[]>(data.days);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const existing = new Set(data.existing);

  const update = (di: number, fn: (d: DayMenu) => DayMenu) =>
    setDays((all) => all.map((d, i) => (i === di ? fn(d) : d)));

  const publish = () => {
    setError(null);
    const clean = days
      .map((d) => ({ ...d, items: d.items.filter((i) => i.name.trim()) }))
      .filter((d) => d.items.length > 0);
    start(async () => {
      const res = await saveMenu({ uploadId: data.uploadId, meal, days: clean });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const today = todayIso();
      const target = clean.some((d) => d.date === today) ? today : res.firstDate ?? clean[0].date;
      router.push(`/?d=${target}&m=${meal}`);
    });
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-[2rem] p-4">
        <div className="relative z-10 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="h-20 w-16 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight font-bold tracking-tight">{data.title ?? "Liste okundu"}</p>
            <p className="mt-0.5 text-sm text-ink-soft">
              {days.length} gün okundu. Kontrol et; yanlış bir şey varsa o günde “Düzenle”ye bas.
            </p>
          </div>
        </div>
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-1 rounded-full p-1" style={{ background: "rgb(255 255 255 / 0.1)" }}>
          {MEALS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMeal(m);
                document.documentElement.dataset.meal = m;
              }}
              className="rounded-full py-2 text-sm font-semibold transition-colors"
              style={m === meal ? { background: "var(--lens)", boxShadow: "inset 0 1px 1px rgb(255 255 255 / .8)" } : { color: "var(--ink-soft)" }}
            >
              {MEAL_LABEL[m]} listesi
            </button>
          ))}
        </div>
      </div>

      {days.map((day, di) => (
        <DayCard
          key={day.date}
          day={day}
          meal={meal}
          replaces={existing.has(day.date)}
          onChange={(fn) => update(di, fn)}
          onRemove={() => setDays((all) => all.filter((_, i) => i !== di))}
        />
      ))}

      {error && <p className="text-center text-accent" role="alert">{error}</p>}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onRestart} className="btn glass flex-1">
          Vazgeç
        </button>
        <button type="button" onClick={publish} disabled={pending || days.length === 0} className="btn btn-accent flex-[2]">
          {pending ? "Yayınlanıyor…" : `${days.length} günü yayınla`}
        </button>
      </div>
    </div>
  );
}

function DayCard({
  day,
  meal,
  replaces,
  onChange,
  onRemove,
}: {
  day: DayMenu;
  meal: Meal;
  replaces: boolean;
  onChange: (fn: (d: DayMenu) => DayMenu) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const setItem = (ii: number, patch: Partial<DayMenu["items"][number]>) =>
    onChange((d) => ({ ...d, items: d.items.map((x, j) => (j === ii ? { ...x, ...patch } : x)) }));

  return (
    <section className="glass glass-sheen rounded-[2rem] p-4">
      <div className="relative z-10">
        <header className="flex items-center justify-between gap-2 px-1">
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight">
            {WEEKDAYS[weekdayIndex(day.date)]}, {formatDayMonth(day.date)}
          </h2>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className={`btn shrink-0 px-4! py-1.5! text-sm ${editing ? "btn-accent" : "glass-thin glass"}`}
          >
            {editing ? "Bitti" : "Düzenle"}
          </button>
        </header>
        {replaces && (
          <p className="mt-1 px-1 text-sm text-accent">Bu gün için kayıtlı liste var, yayınlarsan yerine geçer.</p>
        )}

        {!editing ? (
          <>
            <dl className="mt-3 space-y-2 px-1">
              {day.items.map((it, ii) => (
                <div key={ii} className="grid grid-cols-[4.6rem_1fr] gap-x-3">
                  <dt className="pt-[0.15rem] text-[0.75rem] leading-snug font-semibold text-ink-faint">
                    {CATEGORY_LABEL[it.category]}
                  </dt>
                  <dd className="min-w-0 leading-snug break-words">
                    <span className={`font-medium ${it.name.trim() ? "" : "text-ink-faint italic"}`}>{it.name.trim() || "isimsiz"}</span>
                    {it.gram && <span className="ml-1.5 text-[0.78rem] text-ink-faint tabular-nums">{formatGram(it.gram)}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {day.kcal && <p className="mt-3 px-1 text-sm text-ink-faint tabular-nums">{day.kcal} kcal</p>}
          </>
        ) : (
          <>
            <ul className="mt-3 space-y-2.5">
              {day.items.map((it, ii) => (
                <li key={ii} className="space-y-1.5 rounded-[1.3rem] p-2" style={{ background: "rgb(255 255 255 / 0.07)" }}>
                  <input
                    aria-label="Yemek adı"
                    value={it.name}
                    placeholder="Yemek adı"
                    onChange={(e) => setItem(ii, { name: e.target.value })}
                    className="field px-3! py-2! text-base"
                  />
                  <div className="grid grid-cols-[minmax(0,1fr)_5rem_2.25rem] items-center gap-1.5">
                    <select
                      aria-label="Kategori"
                      value={it.category}
                      onChange={(e) => setItem(ii, { category: e.target.value as typeof it.category })}
                      className="field min-w-0 py-2! pr-1! pl-3! text-sm font-semibold"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
                      ))}
                    </select>
                    <input
                      aria-label="Gramaj"
                      value={it.gram ?? ""}
                      placeholder="gram"
                      inputMode="text"
                      onChange={(e) => setItem(ii, { gram: e.target.value || null })}
                      className="field min-w-0 px-1! py-2! text-center text-base tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label="Kalemi sil"
                      onClick={() => onChange((d) => ({ ...d, items: d.items.filter((_, j) => j !== ii) }))}
                      className="grid size-9 place-items-center rounded-full text-ink-faint hover:text-ink"
                    >
                      <CloseIcon className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1">
              <button
                type="button"
                onClick={() => onChange((d) => ({ ...d, items: [...d.items, { category: meal === "kahvalti" ? "kahvalti" : "ek", name: "", gram: null }] }))}
                className="inline-flex items-center gap-1 text-sm font-semibold text-ink-soft"
              >
                <PlusIcon className="size-4" /> Kalem ekle
              </button>
              <label className="flex items-center gap-2 text-sm text-ink-faint">
                kcal
                <input
                  value={day.kcal ?? ""}
                  onChange={(e) => onChange((d) => ({ ...d, kcal: e.target.value || null }))}
                  className="field w-32! px-3! py-1.5! text-base tabular-nums"
                />
              </label>
            </div>
            <button type="button" onClick={onRemove} className="mt-3 w-full px-1 text-left text-sm text-ink-faint hover:text-accent">
              Bu günü listeden çıkar
            </button>
          </>
        )}
      </div>
    </section>
  );
}
