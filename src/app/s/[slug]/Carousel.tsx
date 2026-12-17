"use client";

import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icons";

export type CarouselSlide = { icon: IconName; title: string; text: string };

/** Auto-rotating highlight carousel. Used by the Modern template only. */
export function Carousel({ slides }: { slides: CarouselSlide[] }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (n <= 1 || paused) return;
    const id = setInterval(() => setI((p) => (p + 1) % n), 4500);
    return () => clearInterval(id);
  }, [n, paused]);

  if (n === 0) return null;
  const s = slides[i];

  return (
    <div
      className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center gap-4 sm:gap-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 sm:h-16 sm:w-16">
          <Icon name={s.icon} className="h-6 w-6 sm:h-8 sm:w-8" />
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-800 sm:text-xl">{s.title}</h3>
          <p className="mt-1 text-sm text-slate-500">{s.text}</p>
        </div>
      </div>

      {n > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-2">
            {slides.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`Show highlight ${k + 1}`}
                onClick={() => setI(k)}
                className={`h-2 rounded-full transition-all ${
                  k === i ? "w-6 bg-emerald-500" : "w-2 bg-slate-200 hover:bg-slate-300"
                }`}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              aria-label="Previous highlight"
              onClick={() => setI((p) => (p - 1 + n) % n)}
              className="flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-slate-200 text-slate-500 hover:bg-slate-50"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next highlight"
              onClick={() => setI((p) => (p + 1) % n)}
              className="flex h-8 w-8 items-center justify-center rounded-full ring-1 ring-slate-200 text-slate-500 hover:bg-slate-50"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
