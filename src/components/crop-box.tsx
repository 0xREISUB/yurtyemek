"use client";

import { useRef } from "react";
import { clampCrop, type CropRect } from "@/lib/image-prep";

type Mode = "move" | "nw" | "ne" | "sw" | "se";
const MIN = 0.08;

/** Fotoğraf üstünde köşelerinden boyutlanan, ortasından sürüklenen kırpma çerçevesi. */
export function CropBox({ src, crop, onChange }: { src: string; crop: CropRect; onChange: (c: CropRect) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: Mode; px: number; py: number; start: CropRect } | null>(null);

  const begin = (e: React.PointerEvent<HTMLElement>) => {
    const mode = e.currentTarget.dataset.mode as Mode;
    e.preventDefault();
    e.stopPropagation();
    boxRef.current?.setPointerCapture(e.pointerId);
    drag.current = { mode, px: e.clientX, py: e.clientY, start: crop };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    const rect = boxRef.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const dx = (e.clientX - d.px) / rect.width;
    const dy = (e.clientY - d.py) / rect.height;
    const s = d.start;
    let { x, y, w, h } = s;

    if (d.mode === "move") {
      x = Math.min(Math.max(s.x + dx, 0), 1 - s.w);
      y = Math.min(Math.max(s.y + dy, 0), 1 - s.h);
    } else {
      const right = s.x + s.w;
      const bottom = s.y + s.h;
      if (d.mode === "nw" || d.mode === "sw") {
        x = Math.min(Math.max(s.x + dx, 0), right - MIN);
        w = right - x;
      } else {
        w = Math.min(Math.max(s.w + dx, MIN), 1 - s.x);
      }
      if (d.mode === "nw" || d.mode === "ne") {
        y = Math.min(Math.max(s.y + dy, 0), bottom - MIN);
        h = bottom - y;
      } else {
        h = Math.min(Math.max(s.h + dy, MIN), 1 - s.y);
      }
    }
    onChange(clampCrop({ x, y, w, h }));
  };

  const end = () => {
    drag.current = null;
  };

  const pct = (v: number) => `${v * 100}%`;
  const corners: { mode: Mode; style: React.CSSProperties }[] = [
    { mode: "nw", style: { left: 0, top: 0, translate: "-50% -50%", cursor: "nwse-resize" } },
    { mode: "ne", style: { right: 0, top: 0, translate: "50% -50%", cursor: "nesw-resize" } },
    { mode: "sw", style: { left: 0, bottom: 0, translate: "-50% 50%", cursor: "nesw-resize" } },
    { mode: "se", style: { right: 0, bottom: 0, translate: "50% 50%", cursor: "nwse-resize" } },
  ];

  return (
    <div className="flex justify-center">
      <div
        ref={boxRef}
        className="relative touch-none select-none"
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <div className="relative overflow-hidden rounded-[1.7rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Seçilen fotoğraf" draggable={false} className="block max-h-[65vh] w-auto max-w-full" />
          <div
            aria-hidden
            className="pointer-events-none absolute"
            style={{ left: pct(crop.x), top: pct(crop.y), width: pct(crop.w), height: pct(crop.h), boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)" }}
          />
        </div>
        <div
          role="presentation"
          data-mode="move"
          onPointerDown={begin}
          className="absolute cursor-move rounded-sm border-2 border-white"
          style={{ left: pct(crop.x), top: pct(crop.y), width: pct(crop.w), height: pct(crop.h) }}
        >
          {corners.map((c) => (
            <span
              key={c.mode}
              data-mode={c.mode}
              onPointerDown={begin}
              aria-hidden
              className="absolute grid size-11 place-items-center"
              style={c.style}
            >
              <span className="size-5 rounded-full border-2 border-white bg-white/90 shadow-md" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
