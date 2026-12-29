import React, { useCallback, useRef } from 'react';
import { formatShortChips } from '../game/rooms';

interface RaiseSliderProps {
  min: number;
  max: number;
  pot: number;
  value: number;
  step: number;
  disabled: boolean;
  onChange: (nextVal: number) => void;
  onConfirmRaise: () => void;
}

/**
 * Vertical power-bar raise slider inspired directly by 8 Ball Pool's cue power meter.
 */
export function RaiseSlider({
  min,
  max,
  pot,
  value,
  step,
  disabled,
  onChange,
  onConfirmRaise,
}: RaiseSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const safeRange = Math.max(1, max - min);
  const clampedValue = Math.max(min, Math.min(max, value));
  const ratio = max <= min ? 1 : (clampedValue - min) / safeRange; // 0 = bottom (min), 1 = top (max/all-in)
  const isAllIn = clampedValue >= max;

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || disabled || max <= min) return;
      const rect = el.getBoundingClientRect();
      const raw = 1 - (clientY - rect.top) / rect.height;
      const pct = Math.max(0, Math.min(1, raw));
      const rawVal = min + pct * (max - min);
      const snapped = pct > 0.985 ? max : Math.round(rawVal / step) * step;
      onChange(Math.max(min, Math.min(max, snapped)));
    },
    [disabled, max, min, onChange, step]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    updateFromClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const setPreset = (target: number) => {
    if (disabled) return;
    const clamped = Math.max(min, Math.min(max, Math.round(target / step) * step));
    onChange(target >= max ? max : clamped);
  };

  // Sober casino power meter: deep sage -> antique ochre -> muted burgundy
  const meterColor =
    ratio > 0.78
      ? 'linear-gradient(to top, #b8893c, #9b2c35)'
      : ratio > 0.4
      ? 'linear-gradient(to top, #27684e, #b8893c)'
      : 'linear-gradient(to top, #1b4d3a, #2f7d5e)';

  return (
    <div
      className={`flex flex-col items-center gap-2 bg-[#101413]/92 border border-white/10 rounded-2xl p-2.5 shadow-[0_14px_30px_rgba(0,0,0,0.55)] select-none w-[72px] sm:w-[82px] transition-opacity ${
        disabled ? 'opacity-35 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top readout */}
      <div className="w-full text-center">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 leading-none">
          {isAllIn ? 'All-In' : 'Subida'}
        </div>
        <div
          className={`font-display font-extrabold text-lg sm:text-xl tabular-nums leading-tight mt-0.5 ${
            isAllIn ? 'text-rose-300' : 'text-[#d9b878]'
          }`}
        >
          {formatShortChips(clampedValue)}
        </div>
      </div>

      {/* Vertical track */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="slider"
        aria-label="Cantidad a subir"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clampedValue}
        tabIndex={disabled ? -1 : 0}
        className="relative w-9 h-[170px] sm:h-[210px] rounded-full bg-[#080a0a] border border-white/12 overflow-hidden touch-none cursor-ns-resize shadow-[inset_0_2px_8px_rgba(0,0,0,0.7)]"
      >
        {/* Power fill */}
        <div
          className="absolute inset-x-0 bottom-0 transition-[height] duration-75"
          style={{
            height: `${Math.max(4, ratio * 100)}%`,
            background: meterColor,
          }}
        />

        {/* Tick marks mimicking 8 Ball Pool cue meter */}
        <div className="absolute inset-0 flex flex-col justify-between py-2.5 pointer-events-none">
          {Array.from({ length: 11 }).map((_, idx) => (
            <div
              key={idx}
              className={`h-[1.5px] mx-auto ${
                idx % 5 === 0 ? 'w-5 bg-[#f0ece1]/40' : 'w-2.5 bg-[#f0ece1]/18'
              }`}
            />
          ))}
        </div>

        {/* Thumb indicator bar */}
        <div
          className="absolute left-1 right-1 h-2.5 rounded-full bg-[#f0ece1] shadow-[0_2px_6px_rgba(0,0,0,0.65)] pointer-events-none"
          style={{
            bottom: `calc(${Math.max(0, Math.min(100, ratio * 100))}% - 5px)`,
          }}
        />
      </div>

      {/* Quick presets */}
      <div className="grid grid-cols-2 gap-1 w-full">
        <button
          type="button"
          onClick={() => setPreset(max)}
          className="py-1 rounded-md bg-[#6e242c]/65 hover:bg-[#822c35]/80 text-[#efe8df] text-[10px] font-bold transition-colors whitespace-nowrap"
        >
          MAX
        </button>
        <button
          type="button"
          onClick={() => setPreset(Math.max(min, pot))}
          className="py-1 rounded-md bg-white/8 hover:bg-white/14 text-stone-200 text-[10px] font-bold transition-colors whitespace-nowrap"
        >
          BOTE
        </button>
        <button
          type="button"
          onClick={() => setPreset(Math.max(min, min + Math.round((max - min) * 0.35)))}
          className="py-1 rounded-md bg-white/8 hover:bg-white/14 text-stone-200 text-[10px] font-bold transition-colors whitespace-nowrap"
        >
          ½
        </button>
        <button
          type="button"
          onClick={() => setPreset(min)}
          className="py-1 rounded-md bg-white/8 hover:bg-white/14 text-stone-200 text-[10px] font-bold transition-colors whitespace-nowrap"
        >
          MIN
        </button>
      </div>

      {/* Quick confirm */}
      <button
        type="button"
        onClick={onConfirmRaise}
        className="w-full py-1.5 rounded-lg bg-[#b8893c] hover:bg-[#c89646] text-[#14110c] font-display font-extrabold text-sm tracking-wide uppercase transition-colors shadow-sm"
      >
        OK
      </button>
    </div>
  );
}
