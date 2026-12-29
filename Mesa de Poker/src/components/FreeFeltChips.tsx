import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Undo2, Send } from 'lucide-react';
import { pokerAudio } from '../game/audio';
import {
  ChipDenom,
  computeRemainingInventory,
  decomposeExactBetStacks,
} from '../game/chipDenominations';
import { drawSculptedChip } from '../game/chipPhysics';
import { formatChips, formatShortChips } from '../game/rooms';

// ──────────────────────────────────────────────────────────────────────────
// 1. Bare Physical Chip Stack on Open Felt (NO box, NO pill, NO border!)
// ──────────────────────────────────────────────────────────────────────────

interface BareFeltBetProps {
  amount: number;
  previewExtra?: number; // extra chips previewed via RaiseSlider or staged drag
  denoms: ChipDenom[];
  chipRadius?: number;
  maxTowers?: number;
  maxPerTower?: number;
  labelPrefix?: string;
  subtleText?: string;
  showText?: boolean;
  interactive?: boolean;
  onPullBack?: () => void;
  className?: string;
}

/**
 * Renders exact physical clay chip stacks directly on the matte wool felt
 * with progressive depth darkening, grounded contact shadows, and damped bounce.
 * Optionally shows only a tiny plain-text amount underneath — zero boxes or pills.
 */
export function BareFeltBet({
  amount,
  previewExtra = 0,
  denoms,
  chipRadius = 15,
  maxTowers = 4,
  maxPerTower = 8,
  labelPrefix = '',
  subtleText,
  showText = true,
  interactive = false,
  onPullBack,
  className = '',
}: BareFeltBetProps) {
  const totalDisplay = Math.max(0, Math.floor(amount) + Math.floor(previewExtra));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wobbleRef = useRef(0);
  const prevRef = useRef(totalDisplay);

  const stacks = useMemo(
    () => decomposeExactBetStacks(totalDisplay, denoms, maxTowers, maxPerTower),
    [denoms, maxPerTower, maxTowers, totalDisplay]
  );

  useEffect(() => {
    if (totalDisplay > prevRef.current && totalDisplay > 0) {
      wobbleRef.current = 1;
    }
    prevRef.current = totalDisplay;
  }, [totalDisplay]);

  const width = Math.max(
    chipRadius * 2.8,
    stacks.length * (chipRadius * 1.92) + chipRadius * 1.15
  );
  const height = chipRadius * 1.7 + maxPerTower * 3.8 + 14;

  useEffect(() => {
    if (totalDisplay <= 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let rafId = 0;
    let lastTs = performance.now();

    const draw = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (wobbleRef.current > 0.005) {
        wobbleRef.current *= Math.pow(0.032, dt);
      } else {
        wobbleRef.current = 0;
      }

      const cx = width / 2;
      const baseY = height - chipRadius * 0.9 - 4;
      const n = stacks.length;
      const spacing = chipRadius * 1.78;
      // Crisp visible vertical clay-chip micro-offset with grounded dark base shadow
      const step = Math.max(2.9, chipRadius * 0.22);

      stacks.forEach((stack, sIdx) => {
        const offsetX = n === 1 ? 0 : (sIdx - (n - 1) / 2) * spacing;
        const offsetY = n >= 3 && sIdx === 1 ? -4 : sIdx % 2 === 1 ? 2.2 : -1;

        for (let i = 0; i < stack.count; i += 1) {
          const isTop = i === stack.count - 1;
          const phase = ts * 0.03 + sIdx * 1.5 + i * 0.6;
          const bounceZ = isTop ? Math.abs(Math.sin(phase * 1.15)) * wobbleRef.current * 4.6 : 0;
          const wobX = wobbleRef.current * Math.sin(phase) * (0.28 + i * 0.16) * 1.9;
          const wobTilt = wobbleRef.current * Math.sin(phase) * 0.08;

          const seed = Math.sin((i + 1) * 19.13 + (sIdx + 1) * 71.7) * 43758.5453;
          const frac = seed - Math.floor(seed);
          const jitterX = i === 0 ? 0 : (frac - 0.5) * 2.2;
          const jitterY = i === 0 ? 0 : Math.cos((i + sIdx) * 3.1) * 0.4;
          const depthShade = Math.min(0.38, (stack.count - 1 - i) * 0.075);

          drawSculptedChip(ctx, {
            x: cx + offsetX + jitterX + wobX,
            y: baseY + offsetY + jitterY - i * step,
            z: bounceZ,
            radius: chipRadius,
            tiltX: wobTilt,
            tiltY: wobbleRef.current * Math.cos(phase) * 0.03,
            spin: (i * 0.44 + sIdx * 0.9 + frac * 0.6) % (Math.PI * 2),
            denom: stack.denom,
            shadowOpacity: i === 0 ? 0.72 : 0.15,
            depthShade,
          });
        }
      });

      if (wobbleRef.current > 0.005) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [chipRadius, height, stacks, totalDisplay, width]);

  if (totalDisplay <= 0) return null;

  return (
    <div
      className={`relative flex flex-col items-center select-none ${
        interactive ? 'cursor-pointer group' : 'pointer-events-none'
      } ${className}`}
      onClick={interactive ? onPullBack : undefined}
      title={interactive ? 'Clic para devolver ficha' : undefined}
    >
      <canvas
        ref={canvasRef}
        style={{ width, height }}
        className={`shrink-0 transition-transform duration-150 ${
          interactive ? 'group-hover:-translate-y-0.5' : ''
        }`}
        aria-hidden="true"
      />
      {showText && (
        <span
          className={`font-mono text-[10px] font-semibold tabular-nums leading-none -mt-1 tracking-tight ${
            previewExtra > 0 ? 'text-[#dfc182]' : 'text-stone-200/72'
          }`}
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}
        >
          {subtleText ?? `${labelPrefix}${formatChips(totalDisplay)}`}
        </span>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// 2. Single Sculpted Flying Clay Chip Canvas (for arc sweeps & payouts)
// ──────────────────────────────────────────────────────────────────────────

export function FlyingClayChip({
  denom,
  radius = 17,
}: {
  denom: ChipDenom;
  radius?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const w = Math.ceil(radius * 2.8);
  const h = Math.ceil(radius * 2.2);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = w * dpr;
    c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawSculptedChip(ctx, {
      x: w / 2,
      y: h / 2 - 2,
      z: 0,
      radius,
      tiltX: 0.08,
      tiltY: -0.05,
      spin: 0.4,
      denom,
      shadowOpacity: 0.12,
    });
  }, [denom, h, radius, w]);

  return <canvas ref={ref} style={{ width: w, height: h }} className="pointer-events-none select-none" />;
}

// ──────────────────────────────────────────────────────────────────────────
// 3. Free Open-Felt Draggable Chip Stacks (Zero Fixed Tray / Zero Box!)
// ──────────────────────────────────────────────────────────────────────────

interface FreeStack {
  id: number;
  denomIndex: number;
  count: number;
  // Normalized anchor coordinates inside the bottom open-felt strip (0..1)
  nx: number;
  ny: number;
  // Live physics offset in pixels (friction slide & damped micro-bounce)
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  tiltX: number;
  tiltY: number;
  wobble: number;
  spinSeed: number;
  impactPending: boolean;
  impactOnStack: boolean;
}

interface ActiveFreeDrag {
  stackId: number;
  denomIndex: number;
  denom: ChipDenom;
  carryCount: number; // 1 for top chip pull, or full stack count
  clientX: number;
  clientY: number;
  lastClientX: number;
  lastClientY: number;
  startClientX: number;
  startClientY: number;
  vx: number;
  vy: number;
  z: number;
  tiltX: number;
  tiltY: number;
  spin: number;
  startTime: number;
  pointerId: number;
}

interface FreeFeltChipFieldProps {
  totalChips: number;
  stagedAmount: number;
  denoms: ChipDenom[];
  toCall: number;
  canAct: boolean;
  onStageChange: (nextStaged: number) => void;
  onCommitStaged: () => void;
  onClearStaged: () => void;
}

// Compact chip stack scale resting snugly beside the player's hole cards
const CHIP_R = 15;
const STACK_CANVAS_W = 52;
const STACK_CANVAS_H = 82;

// Exactly 2 fixed compact stacks flanking the player's cards (left & right) inside a centered 440px felt zone
const LEFT_SLOT = { nx: 0.19, ny: 0.50 };
const RIGHT_SLOT = { nx: 0.81, ny: 0.50 };
const DEFAULT_SLOTS: Array<{ nx: number; ny: number }> = [LEFT_SLOT, RIGHT_SLOT];

// Snap strictly to the left or right compact stack slot (zero horizontal dispersion)
function relocateIntoSafeFeltZone(nx: number): { nx: number; ny: number } {
  return nx < 0.5 ? LEFT_SLOT : RIGHT_SLOT;
}

/**
 * Borderless open-felt free-drag chip workspace:
 * - Zero enclosed tray box: player's clay stacks sit directly on the wool felt flanking the cards
 * - Drag any single top chip (grab top) or entire pile (grab lower base or hold Shift)
 * - Move freely, separate into new stacks, merge same-value stacks, or push forward onto the felt to bet
 * - While dragging: scale 1.06, elevated detached blurry shadow, rendered on unclipped body portal
 * - On drop: friction slide deceleration + damped spring micro-bounce + synced dry clay "clack"
 */
export function FreeFeltChipField({
  totalChips,
  stagedAmount,
  denoms,
  toCall,
  canAct,
  onStageChange,
  onCommitStaged,
  onClearStaged,
}: FreeFeltChipFieldProps) {
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stackCanvasRefs = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const nextIdRef = useRef(1);
  const dragRef = useRef<ActiveFreeDrag | null>(null);
  const hoverStackIdRef = useRef<number | null>(null);

  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [fieldSize, setFieldSize] = useState({ w: 1080, h: 150 });

  const { rack } = useMemo(
    () => computeRemainingInventory(totalChips, stagedAmount, denoms),
    [denoms, stagedAmount, totalChips]
  );

  // Collapse all player denominations into exactly 2 compact stacks (left & right of cards)
  const buildTwoCompactStacks = useCallback(
    (counts: number[]): Array<{ denomIndex: number; count: number; slot: { nx: number; ny: number } }> => {
      const totalCount = counts.reduce((acc, c) => acc + (c ?? 0), 0);
      if (totalCount <= 0) return [];

      const leftIndices = denoms.map((_, i) => i).filter((i) => i < Math.ceil(denoms.length / 2));
      const rightIndices = denoms.map((_, i) => i).filter((i) => i >= Math.ceil(denoms.length / 2));

      let leftCount = leftIndices.reduce((acc, i) => acc + (counts[i] ?? 0), 0);
      let rightCount = rightIndices.reduce((acc, i) => acc + (counts[i] ?? 0), 0);

      const pickDominant = (indices: number[], fallback: number) =>
        indices.reduce((best, i) => ((counts[i] ?? 0) >= (counts[best] ?? 0) ? i : best), indices[0] ?? fallback);

      let leftDenom = pickDominant(leftIndices, 0);
      let rightDenom = pickDominant(rightIndices, Math.min(denoms.length - 1, 1));

      if (leftCount === 0 && rightCount > 1) {
        leftCount = Math.floor(rightCount / 2);
        rightCount -= leftCount;
        leftDenom = rightDenom;
      } else if (rightCount === 0 && leftCount > 1) {
        rightCount = Math.floor(leftCount / 2);
        leftCount -= rightCount;
        rightDenom = leftDenom;
      }

      const out: Array<{ denomIndex: number; count: number; slot: { nx: number; ny: number } }> = [];
      if (leftCount > 0) out.push({ denomIndex: leftDenom, count: leftCount, slot: LEFT_SLOT });
      if (rightCount > 0) out.push({ denomIndex: rightDenom, count: rightCount, slot: RIGHT_SLOT });
      return out;
    },
    [denoms]
  );

  const makeInitialStacks = useCallback(
    (counts: number[]): FreeStack[] => {
      return buildTwoCompactStacks(counts).map((pair, idx) => ({
        id: nextIdRef.current++,
        denomIndex: pair.denomIndex,
        count: pair.count,
        nx: pair.slot.nx,
        ny: pair.slot.ny,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        tiltX: 0,
        tiltY: 0,
        wobble: 0,
        spinSeed: idx * 0.9 + 0.25,
        impactPending: false,
        impactOnStack: false,
      }));
    },
    [buildTwoCompactStacks]
  );

  const [stacks, setStacks] = useState<FreeStack[]>(() => makeInitialStacks(rack.counts));
  const stacksRef = useRef<FreeStack[]>(stacks);
  useEffect(() => {
    stacksRef.current = stacks;
  }, [stacks]);

  const snapRef = useRef({ denoms, canAct, totalChips, stagedAmount, toCall });
  useEffect(() => {
    snapRef.current = { denoms, canAct, totalChips, stagedAmount, toCall };
  }, [canAct, denoms, stagedAmount, toCall, totalChips]);

  // Measure open-felt width cleanly with ResizeObserver
  useEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setFieldSize({ w: r.width, h: r.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep strictly 2 compact flanking stacks synced with live inventory
  useEffect(() => {
    const grouped = buildTwoCompactStacks(rack.counts);
    setStacks((prev) =>
      grouped.map((pair, idx) => {
        const existing = prev[idx];
        const increased = existing && pair.count > existing.count;
        return {
          id: existing?.id ?? nextIdRef.current++,
          denomIndex: pair.denomIndex,
          count: pair.count,
          nx: pair.slot.nx,
          ny: pair.slot.ny,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          z: increased ? Math.max(existing.z, 5) : 0,
          vz: 0,
          tiltX: 0,
          tiltY: 0,
          wobble: increased ? 0.85 : existing?.wobble ?? 0,
          spinSeed: existing?.spinSeed ?? idx * 0.9 + 0.25,
          impactPending: false,
          impactOnStack: true,
        };
      })
    );
  }, [buildTwoCompactStacks, rack.counts]);

  // Snap dropped chips cleanly into the left or right stack slot (no stray chips)
  const clampToFelt = useCallback((clientX: number, clientY: number) => {
    const el = fieldRef.current;
    if (!el) return { nx: RIGHT_SLOT.nx, ny: RIGHT_SLOT.ny, relY: 100 };
    const r = el.getBoundingClientRect();
    const relX = clientX - r.left;
    const relY = clientY - r.top;
    const rawNx = relX / Math.max(1, r.width);
    const { nx, ny } = relocateIntoSafeFeltZone(rawNx);
    return { nx, ny, relY };
  }, []);

  // Ensure both compact stacks always remain anchored at LEFT_SLOT / RIGHT_SLOT on resize
  useEffect(() => {
    setStacks((prev) => {
      let changed = false;
      const next = prev.slice(0, 2).map((st, idx) => {
        const slot = DEFAULT_SLOTS[idx] ?? RIGHT_SLOT;
        if (Math.abs(slot.nx - st.nx) > 0.002 || Math.abs(slot.ny - st.ny) > 0.002) {
          changed = true;
          return { ...st, nx: slot.nx, ny: slot.ny, ox: 0, oy: 0 };
        }
        return st;
      });
      return changed || next.length !== prev.length ? next : prev;
    });
  }, [fieldSize.w, fieldSize.h]);

  // Finish drag: check front-betting-zone drop, quick tap, merge same-denom, or free felt placement
  const finishDrag = useCallback(
    (clientX: number, clientY: number, pointerId: number) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== pointerId) return;

      const elapsed = performance.now() - d.startTime;
      const dist = Math.hypot(clientX - d.startClientX, clientY - d.startClientY);
      const isQuickTap = elapsed < 220 && dist < 10;
      const { nx, ny, relY } = clampToFelt(clientX, clientY);
      const s = snapRef.current;

      // Dropped forward toward the board (above the lower felt zone) OR quick tap => stage bet!
      const pushedToBetZone = relY < -14 || (d.vy < -520 && dist > 30);

      if ((isQuickTap || pushedToBetZone) && s.canAct) {
        const valueToAdd = d.denom.value * d.carryCount;
        if (valueToAdd > 0 && s.stagedAmount + valueToAdd <= s.totalChips) {
          onStageChange(Math.min(s.totalChips, s.stagedAmount + valueToAdd));
          pokerAudio.chipImpact(s.stagedAmount > 0, 1.0);
        } else {
          // Bounce gently back onto origin stack
          setStacks((prev) =>
            prev.map((st) =>
              st.id === d.stackId ? { ...st, wobble: 0.72, z: 4, vz: 60 } : st
            )
          );
          pokerAudio.chipImpact(true, 0.65);
        }
        dragRef.current = null;
        setIsDraggingUI(false);
        return;
      }

      // Free placement on open felt: check if dropped on top of another stack of the same denomination (MERGE!)
      const fieldRect = fieldRef.current?.getBoundingClientRect();
      const dropVx = Math.max(-240, Math.min(240, d.vx * 0.2));
      const dropVy = Math.max(-180, Math.min(180, d.vy * 0.2));

      setStacks((prev) => {
        const next = prev.map((st) => ({ ...st }));
        const src = next.find((st) => st.id === d.stackId);

        // Locate closest merge target of the SAME denomination within 48px
        let mergeTarget: FreeStack | null = null;
        if (fieldRect) {
          let bestDist = 48;
          for (const candidate of next) {
            if (candidate.denomIndex !== d.denomIndex) continue;
            if (candidate.id === d.stackId && d.carryCount < candidate.count) continue;
            if (candidate.id === d.stackId) continue;
            const cx = fieldRect.left + candidate.nx * fieldRect.width + candidate.ox;
            const cy = fieldRect.top + candidate.ny * fieldRect.height + candidate.oy;
            const cd = Math.hypot(clientX - cx, clientY - cy);
            if (cd < bestDist) {
              bestDist = cd;
              mergeTarget = candidate;
            }
          }
        }

        if (mergeTarget) {
          if (src) {
            if (d.carryCount >= src.count) {
              mergeTarget.count += src.count;
              src.count = 0;
            } else {
              src.count -= d.carryCount;
              mergeTarget.count += d.carryCount;
            }
          }
          mergeTarget.wobble = 1.0;
          mergeTarget.z = 7;
          mergeTarget.vz = -90;
          mergeTarget.vx = dropVx * 0.35;
          mergeTarget.vy = dropVy * 0.35;
          mergeTarget.impactPending = true;
          mergeTarget.impactOnStack = true;
          return next.filter((st) => st.count > 0);
        }

        // Moving entire stack vs splitting off a single chip onto open felt
        if (src && d.carryCount >= src.count) {
          src.nx = nx;
          src.ny = ny;
          src.ox = 0;
          src.oy = 0;
          src.vx = dropVx;
          src.vy = dropVy;
          src.z = 16;
          src.vz = -80;
          src.tiltX = Math.max(-0.28, Math.min(0.28, dropVx * 0.0012));
          src.tiltY = Math.max(-0.22, Math.min(0.22, dropVy * 0.001));
          src.wobble = 0.85;
          src.impactPending = true;
          src.impactOnStack = false;
          return next;
        }

        if (src && src.count > d.carryCount) {
          src.count -= d.carryCount;
          const created: FreeStack = {
            id: nextIdRef.current++,
            denomIndex: d.denomIndex,
            count: d.carryCount,
            nx,
            ny,
            ox: 0,
            oy: 0,
            vx: dropVx,
            vy: dropVy,
            z: 18,
            vz: -90,
            tiltX: Math.max(-0.28, Math.min(0.28, dropVx * 0.0012)),
            tiltY: Math.max(-0.22, Math.min(0.22, dropVy * 0.001)),
            wobble: 0.78,
            spinSeed: Math.random() * Math.PI * 2,
            impactPending: true,
            impactOnStack: false,
          };
          next.push(created);
          return next;
        }

        return next;
      });

      dragRef.current = null;
      setIsDraggingUI(false);
    },
    [clampToFelt, onStageChange]
  );

  // Global window pointer listeners while dragging so chips move anywhere unclipped
  useEffect(() => {
    if (!isDraggingUI) return;

    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      d.vx = (e.clientX - d.lastClientX) * 48;
      d.vy = (e.clientY - d.lastClientY) * 48;
      d.lastClientX = e.clientX;
      d.lastClientY = e.clientY;
      d.clientX = e.clientX;
      d.clientY = e.clientY;
      d.spin += d.vx * 0.00016;
    };

    const onUp = (e: PointerEvent) => {
      finishDrag(e.clientX, e.clientY, e.pointerId);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [finishDrag, isDraggingUI]);

  // Unified 60fps Canvas loop: renders every free felt stack (with friction slide, damped bounce & depth shade)
  // AND the unclipped body-level portal drag chip/stack (scale 1.06 + separated blurry shadow)
  useEffect(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const list = stacksRef.current;
      const dragging = dragRef.current;

      for (const st of list) {
        // Friction slide deceleration across matte wool felt
        if (Math.abs(st.vx) > 0.4 || Math.abs(st.vy) > 0.4) {
          st.ox += st.vx * dt;
          st.oy += st.vy * dt;
          const damp = Math.exp(-9.2 * dt);
          st.vx *= damp;
          st.vy *= damp;
          if (Math.abs(st.vx) < 0.8 && Math.abs(st.vy) < 0.8) {
            st.vx = 0;
            st.vy = 0;
          }
        }

        // Gravity & damped micro-bounce spring
        if (st.z > 0 || st.vz !== 0) {
          st.vz -= 760 * dt;
          st.z += st.vz * dt;
          if (st.z <= 0) {
            st.z = 0;
            if (st.impactPending) {
              st.impactPending = false;
              pokerAudio.chipImpact(st.impactOnStack || st.count > 1, 0.92);
            }
            if (Math.abs(st.vz) > 42) {
              st.vz = -st.vz * 0.34;
              st.wobble = Math.max(st.wobble, 0.55);
            } else {
              st.vz = 0;
            }
          }
        }

        // Smooth tilt & wobble settle
        st.tiltX *= Math.pow(0.025, dt);
        st.tiltY *= Math.pow(0.025, dt);
        if (st.wobble > 0.005) {
          st.wobble *= Math.pow(0.032, dt);
        } else {
          st.wobble = 0;
        }

        // Render this physical stack onto its dedicated mini transparent canvas
        const c = stackCanvasRefs.current.get(st.id);
        if (!c) continue;
        const tw = Math.round(STACK_CANVAS_W * dpr);
        const th = Math.round(STACK_CANVAS_H * dpr);
        if (c.width !== tw || c.height !== th) {
          c.width = tw;
          c.height = th;
        }
        const ctx = c.getContext('2d');
        if (!ctx) continue;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, STACK_CANVAS_W, STACK_CANVAS_H);

        const isBeingDraggedAll = dragging?.stackId === st.id && dragging.carryCount >= st.count;
        const visibleCount = isBeingDraggedAll
          ? 0
          : Math.min(
              8,
              dragging?.stackId === st.id ? Math.max(0, st.count - dragging.carryCount) : st.count
            );

        if (visibleCount <= 0) continue;

        const denom = snapRef.current.denoms[st.denomIndex];
        if (!denom) continue;

        const isHov = hoverStackIdRef.current === st.id && !dragging && snapRef.current.canAct;
        const cx = STACK_CANVAS_W / 2;
        const baseY = STACK_CANVAS_H - 22;
        // Guarantee at least 4 crisp stacked layers per pile with 2.6px vertical step & dark base shadow
        const visualLayers = Math.max(4, Math.min(7, visibleCount));

        for (let i = 0; i < visualLayers; i += 1) {
          const isTop = i === visualLayers - 1;
          const phase = ts * 0.03 + st.id * 1.3 + i * 0.55;
          const wobX = st.wobble * Math.sin(phase) * (0.28 + i * 0.18) * 2.0;
          const wobTilt = st.wobble * Math.sin(phase) * 0.085;
          const jitterX = i === 0 ? 0 : i % 2 === 0 ? 0.6 : -0.6;
          const lift = (isHov && isTop ? 6 : 0) + st.z * (isTop ? 1 : 0.72);
          const depthShade = Math.min(0.42, (visualLayers - 1 - i) * 0.08);

          drawSculptedChip(ctx, {
            x: cx + jitterX + wobX,
            y: baseY - i * 2.6,
            z: lift,
            radius: CHIP_R,
            tiltX: st.tiltX + wobTilt,
            tiltY: st.tiltY + (isHov && isTop ? -0.09 : 0),
            spin: st.spinSeed + i * 0.24,
            denom,
            shadowOpacity: i === 0 ? 0.82 : 0.16,
            depthShade,
          });
        }
      }

      // Render actively dragged chip or stack inside the unclipped body portal overlay (scale 1.06 + separated blurry shadow)
      const overlay = overlayCanvasRef.current;
      if (overlay) {
        const octx = overlay.getContext('2d');
        if (octx) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const tw = Math.round(vw * dpr);
          const th = Math.round(vh * dpr);
          if (overlay.width !== tw || overlay.height !== th) {
            overlay.width = tw;
            overlay.height = th;
          }
          octx.setTransform(dpr, 0, 0, dpr, 0, 0);
          octx.clearRect(0, 0, vw, vh);

          if (dragging) {
            dragging.z += (26 - dragging.z) * Math.min(1, dt * 18);
            const targetTiltX = Math.max(-0.42, Math.min(0.42, dragging.vx * 0.0012));
            const targetTiltY = Math.max(-0.32, Math.min(0.32, dragging.vy * 0.001));
            dragging.tiltX += (targetTiltX - dragging.tiltX) * Math.min(1, dt * 16);
            dragging.tiltY += (targetTiltY - dragging.tiltY) * Math.min(1, dt * 16);
            dragging.vx *= Math.pow(0.05, dt);
            dragging.vy *= Math.pow(0.05, dt);

            const drawCount = Math.min(6, dragging.carryCount);
            // Soft elevated separated contact shadow below the dragged chip/stack
            octx.save();
            octx.translate(dragging.clientX + 8, dragging.clientY + 26);
            octx.scale(1, 0.56);
            const shR = CHIP_R * 1.48;
            const shGrad = octx.createRadialGradient(0, 0, shR * 0.1, 0, 0, shR);
            shGrad.addColorStop(0, 'rgba(0,0,0,0.40)');
            shGrad.addColorStop(0.55, 'rgba(0,0,0,0.18)');
            shGrad.addColorStop(1, 'rgba(0,0,0,0)');
            octx.fillStyle = shGrad;
            octx.beginPath();
            octx.arc(0, 0, shR, 0, Math.PI * 2);
            octx.fill();
            octx.restore();

            for (let i = 0; i < drawCount; i += 1) {
              const depthShade = Math.min(0.32, (drawCount - 1 - i) * 0.068);
              drawSculptedChip(octx, {
                x: dragging.clientX,
                y: dragging.clientY + 12 - i * 4.2,
                z: dragging.z * 0.55,
                radius: CHIP_R * 1.06, // required 1.06 elevated drag scale
                tiltX: dragging.tiltX,
                tiltY: dragging.tiltY,
                spin: dragging.spin + i * 0.22,
                denom: dragging.denom,
                shadowOpacity: 0,
                depthShade,
              });
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const startStackDrag = (e: React.PointerEvent<HTMLDivElement>, st: FreeStack) => {
    const s = snapRef.current;
    const denom = s.denoms[st.denomIndex];
    if (!denom) return;

    e.preventDefault();
    e.stopPropagation();

    // Grab top half => pull 1 single chip; grab lower base (or hold Shift) => move entire stack!
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const grabWholeStack = e.shiftKey || (st.count > 1 && relY > 0.58);
    const carryCount = grabWholeStack ? st.count : 1;

    pokerAudio.chipPickup();
    if (grabWholeStack) {
      pokerAudio.chipSlide();
    }

    dragRef.current = {
      stackId: st.id,
      denomIndex: st.denomIndex,
      denom,
      carryCount,
      clientX: e.clientX,
      clientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      startClientX: e.clientX,
      startClientY: e.clientY,
      vx: 0,
      vy: 0,
      z: 10,
      tiltX: 0,
      tiltY: 0,
      spin: st.spinSeed,
      startTime: performance.now(),
      pointerId: e.pointerId,
    };
    setIsDraggingUI(true);
  };

  return (
    <>
      {/* Exactly 2 compact chip stacks flanking left & right of the player's cards on the green felt */}
      <div
        ref={fieldRef}
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-1 w-full max-w-[440px] h-[108px] overflow-visible z-10"
        aria-label="Fichas del jugador sobre el paño"
      >
        {/* Very subtle open-felt hint when dragging a chip upward to bet */}
        {isDraggingUI && canAct && (
          <div
            className="absolute left-1/2 -top-8 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d9ba79]/75 pointer-events-none select-none"
            style={{ textShadow: '0 1px 4px rgba(0,0,0,0.85)' }}
          >
            Suelta arriba para apostar
          </div>
        )}

        {stacks.map((st) => {
          const leftPx = st.nx * fieldSize.w + st.ox;
          const topPx = st.ny * fieldSize.h + st.oy;
          const isHov = hoveredId === st.id && !isDraggingUI;

          return (
            <div
              key={st.id}
              data-free-stack="true"
              style={{
                left: leftPx,
                top: topPx,
                width: STACK_CANVAS_W,
                height: STACK_CANVAS_H,
                transform: 'translate(-50%, -62%)',
                zIndex: isHov ? 25 : Math.round(topPx),
              }}
              className={`absolute pointer-events-auto touch-none select-none flex flex-col items-center ${
                isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              onPointerDown={(e) => startStackDrag(e, st)}
              onPointerEnter={() => {
                hoverStackIdRef.current = st.id;
                setHoveredId(st.id);
              }}
              onPointerLeave={() => {
                if (hoverStackIdRef.current === st.id) hoverStackIdRef.current = null;
                setHoveredId((prev) => (prev === st.id ? null : prev));
              }}
              title="Arrastra arriba para apostar · Base/Shift: mover pila"
            >
              <canvas
                ref={(el) => {
                  if (el) stackCanvasRefs.current.set(st.id, el);
                  else stackCanvasRefs.current.delete(st.id);
                }}
                style={{ width: STACK_CANVAS_W, height: STACK_CANVAS_H }}
                className="pointer-events-none shrink-0"
              />
              {/* Discreet minimal plain-text count directly beneath stack (no box, no border) */}
              {st.count > 1 && (
                <span
                  className="font-mono text-[9px] font-semibold text-stone-200/52 tabular-nums leading-none -mt-3.5 pointer-events-none"
                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                >
                  ×{st.count}
                </span>
              )}
            </div>
          );
        })}

        {/* Compact staged bet confirm controls only when player pushed chips forward */}
        {stagedAmount > 0 && canAct && (
          <div className="pointer-events-auto absolute -right-24 sm:-right-36 bottom-1 flex items-center gap-1.5 z-30 animate-modal-in">
            <button
              type="button"
              onClick={() => {
                pokerAudio.chipImpact(true, 0.72);
                onClearStaged();
              }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#111514]/88 hover:bg-[#1a201e] border border-white/12 text-[10px] font-semibold text-stone-200 transition-colors"
              title="Devolver fichas a tus pilas"
            >
              <Undo2 className="w-3 h-3" />
              Devolver
            </button>
            <button
              type="button"
              onClick={onCommitStaged}
              className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#b8893c] hover:bg-[#c89646] text-[#14110c] font-display font-extrabold text-xs uppercase tracking-wide shadow-md transition-colors whitespace-nowrap"
            >
              <Send className="w-3 h-3" />
              {stagedAmount >= totalChips
                ? 'All-In'
                : stagedAmount === toCall && toCall > 0
                ? `Igualar ${formatShortChips(stagedAmount)}`
                : `Apostar ${formatShortChips(stagedAmount)}`}
            </button>
          </div>
        )}
      </div>

      {/* Unclipped body-level portal canvas for elevated dragging (scale 1.06 + separated blurry shadow) */}
      {isDraggingUI &&
        typeof document !== 'undefined' &&
        createPortal(
          <canvas
            ref={overlayCanvasRef}
            className="fixed inset-0 w-screen h-screen pointer-events-none z-[90]"
            aria-hidden="true"
          />,
          document.body
        )}
    </>
  );
}
