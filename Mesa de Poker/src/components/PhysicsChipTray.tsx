import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Undo2, Send } from 'lucide-react';
import { pokerAudio } from '../game/audio';
import { ChipDenom, computeRemainingInventory } from '../game/chipDenominations';
import {
  drawRipple,
  drawSculptedChip,
  PhysicsProjectileChip,
  RippleEffect,
  stepPhysicsChip,
} from '../game/chipPhysics';
import { formatChips, formatShortChips } from '../game/rooms';

interface PhysicsPotDisplayProps {
  amount: number;
  denoms: ChipDenom[];
  chipRadius?: number;
  maxTowers?: number;
  maxPerTower?: number;
  className?: string;
}

/**
 * Live sculpted Canvas 2D pot/stack display with progressive layer darkening,
 * grounded contact shadows, and damped micro-bounce when new chips land.
 */
export function PhysicsPotDisplay({
  amount,
  denoms,
  chipRadius = 18,
  maxTowers = 3,
  maxPerTower = 6,
  className = '',
}: PhysicsPotDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wobbleRef = useRef(0);
  const prevAmountRef = useRef(amount);
  const ripplesRef = useRef<RippleEffect[]>([]);

  const stacks = useMemo(() => {
    if (amount <= 0) return [];
    let left = Math.floor(amount);
    const out: { denom: ChipDenom; count: number }[] = [];
    for (let i = denoms.length - 1; i >= 0; i -= 1) {
      if (left >= denoms[i].value) {
        const c = Math.floor(left / denoms[i].value);
        out.push({ denom: denoms[i], count: Math.min(maxPerTower, c) });
        left -= c * denoms[i].value;
      }
      if (out.length >= maxTowers) break;
    }
    if (out.length === 0) {
      out.push({ denom: denoms[0], count: 1 });
    }
    return out;
  }, [amount, denoms, maxPerTower, maxTowers]);

  useEffect(() => {
    if (amount > prevAmountRef.current && amount > 0) {
      wobbleRef.current = 1;
      ripplesRef.current.push({
        x: 0,
        y: 0,
        radius: chipRadius * 0.65,
        maxRadius: chipRadius * 2.0,
        alpha: 0.48,
        color: '#c9a35a',
      });
    }
    prevAmountRef.current = amount;
  }, [amount, chipRadius]);

  const width = Math.max(chipRadius * 2.9, stacks.length * (chipRadius * 1.96) + chipRadius * 1.2);
  const height = chipRadius * 1.7 + maxPerTower * 4.4 + 16;

  useEffect(() => {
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
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (wobbleRef.current > 0.005) {
        wobbleRef.current *= Math.pow(0.035, dt);
      } else {
        wobbleRef.current = 0;
      }

      const cx = width / 2;
      const baseY = height - chipRadius * 0.9 - 5;

      // Subtle felt ripple on new chip drop
      ripplesRef.current = ripplesRef.current.filter((r) => {
        r.radius += dt * 72;
        r.alpha -= dt * 1.6;
        if (r.alpha > 0.02) {
          drawRipple(ctx, { ...r, x: cx, y: baseY + 4 });
          return true;
        }
        return false;
      });

      const n = stacks.length;
      const spacing = chipRadius * 1.78;
      stacks.forEach((stack, sIdx) => {
        const offsetX = n === 1 ? 0 : (sIdx - (n - 1) / 2) * spacing;
        const offsetY = n === 3 && sIdx === 1 ? -5 : sIdx % 2 === 1 ? 2.5 : -1;
        const step = Math.max(3.5, chipRadius * 0.235);

        for (let i = 0; i < stack.count; i += 1) {
          const isTop = i === stack.count - 1;
          const phase = ts * 0.028 + sIdx * 1.6 + i * 0.65;
          const wobX = wobbleRef.current * Math.sin(phase) * (0.28 + i * 0.16) * 2.0;
          const wobTilt = wobbleRef.current * Math.sin(phase) * 0.085 * (isTop ? 1.5 : 0.65);
          const bounceZ = isTop
            ? Math.abs(Math.sin(phase * 1.1)) * wobbleRef.current * 4.8
            : Math.abs(Math.sin(phase * 1.1)) * wobbleRef.current * (i * 0.25);

          const seed = Math.sin((i + 1) * 12.9898 + (sIdx + 1) * 78.233) * 43758.5453;
          const frac = seed - Math.floor(seed);
          const jitterX = i === 0 ? 0 : (frac - 0.5) * 2.8;
          const jitterY = i === 0 ? 0 : Math.cos((i + sIdx) * 3.7) * 0.45;
          // Progressive darkening on lower layers so real stack depth reads cleanly
          const depthShade = Math.min(0.36, (stack.count - 1 - i) * 0.075);

          drawSculptedChip(ctx, {
            x: cx + offsetX + jitterX + wobX,
            y: baseY + offsetY + jitterY - i * step,
            z: bounceZ,
            radius: chipRadius,
            tiltX: wobTilt,
            tiltY: wobbleRef.current * Math.cos(phase) * 0.035,
            spin: (i * 0.42 + sIdx * 0.85 + frac * 0.55) % (Math.PI * 2),
            denom: stack.denom,
            shadowOpacity: i === 0 ? 0.56 : 0.14,
            depthShade,
          });
        }
      });

      if (wobbleRef.current > 0.005 || ripplesRef.current.length > 0) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [chipRadius, height, stacks, width, amount]);

  if (amount <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className={`pointer-events-none select-none shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}

interface PhysicsChipTrayProps {
  totalChips: number;
  stagedAmount: number;
  denoms: ChipDenom[];
  toCall: number;
  canAct: boolean;
  onStageChange: (nextStaged: number) => void;
  onCommitStaged: () => void;
  onClearStaged: () => void;
}

interface DragState {
  denomIndex: number;
  denom: ChipDenom;
  x: number;
  y: number;
  clientX: number;
  clientY: number;
  lastX: number;
  lastY: number;
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  z: number;
  tiltX: number;
  tiltY: number;
  spin: number;
  startTime: number;
  source: 'rack' | 'staged';
  pointerId: number;
}

/**
 * Interactive Canvas 2D Physics Chip Tray:
 * - Generous top headroom & uniform spacing eliminate any chip clipping at rest or hover
 * - Actively dragged chip renders in a fixed body-level portal canvas so dragging outside
 *   the rack or table NEVER clips behind ancestor overflow containers
 * - Authentic matte clay chips with progressive stack darkening & damped micro-bounce
 */
export function PhysicsChipTray({
  totalChips,
  stagedAmount,
  denoms,
  toCall,
  canAct,
  onStageChange,
  onCommitStaged,
  onClearStaged,
}: PhysicsChipTrayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const hoverSlotRef = useRef<{ zone: 'rack' | 'staged'; index: number } | null>(null);
  const projectilesRef = useRef<PhysicsProjectileChip[]>([]);
  const ripplesRef = useRef<RippleEffect[]>([]);
  const stackWobbleRef = useRef<number[]>([0, 0, 0, 0]);
  const stagedWobbleRef = useRef<number>(0);
  const projIdRef = useRef(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const { rack, staged } = useMemo(
    () => computeRemainingInventory(totalChips, stagedAmount, denoms),
    [denoms, stagedAmount, totalChips]
  );

  // Latest snapshot for RAF loop & window listeners
  const snapRef = useRef({ rack, staged, totalChips, stagedAmount, denoms, canAct, toCall });
  useEffect(() => {
    snapRef.current = { rack, staged, totalChips, stagedAmount, denoms, canAct, toCall };
  }, [canAct, denoms, rack, staged, stagedAmount, toCall, totalChips]);

  // Generous vertical headroom (150px) ensures 7-chip stacks + hover lift + wobble never clip
  const CANVAS_W = 428;
  const CANVAS_H = 150;
  const CHIP_R = 20.5;

  const getLayout = useCallback(() => {
    // Tray recessed rail spans x: 12..276 (center 144), y: 46..132 (height 86)
    const rackBox = { x: 12, y: 46, w: 264, h: 86 };
    const rackGap = 60;
    const rackStartX = rackBox.x + (rackBox.w - rackGap * 3) / 2; // 54 -> 54, 114, 174, 234
    const rackY = 109;
    const rackPositions = [0, 1, 2, 3].map((i) => ({
      x: rackStartX + i * rackGap,
      y: rackY,
    }));
    const stagedPos = { x: 352, y: 105 };
    const throwZoneY = 64;
    return { rackBox, rackPositions, stagedPos, throwZoneY };
  }, []);

  const toCanvasCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }, []);

  const hitTest = useCallback(
    (cx: number, cy: number): { zone: 'rack' | 'staged'; index: number } | null => {
      const { rackPositions, stagedPos } = getLayout();
      const s = snapRef.current;

      // Check staged pile first
      if (s.stagedAmount > 0 && Math.hypot(cx - stagedPos.x, cy - (stagedPos.y - 4)) <= CHIP_R + 20) {
        return { zone: 'staged', index: 0 };
      }

      // Check rack stacks
      for (let i = 0; i < rackPositions.length; i += 1) {
        const pos = rackPositions[i];
        const count = s.rack.counts[i] ?? 0;
        if (count <= 0) continue;
        const visualTopY = pos.y - Math.min(6, count - 1) * 4.0;
        if (
          Math.abs(cx - pos.x) <= CHIP_R + 8 &&
          cy >= visualTopY - CHIP_R &&
          cy <= pos.y + CHIP_R * 0.9
        ) {
          return { zone: 'rack', index: i };
        }
      }
      return null;
    },
    [getLayout]
  );

  const spawnProjectile = useCallback(
    (
      denom: ChipDenom,
      fromX: number,
      fromY: number,
      fromZ: number,
      targetX: number,
      targetY: number,
      vx: number,
      vy: number,
      mode: 'toss' | 'return',
      stackIdx?: number
    ) => {
      projectilesRef.current.push({
        id: ++projIdRef.current,
        denom,
        x: fromX,
        y: fromY,
        z: fromZ,
        vx,
        vy,
        vz: mode === 'toss' ? 205 : 165,
        targetX,
        targetY,
        tiltX: Math.max(-0.4, Math.min(0.4, vx * 0.0012)),
        tiltY: -0.18,
        spin: Math.random() * Math.PI * 2,
        vSpin: (Math.random() - 0.5) * 9,
        settled: false,
        hasNotifiedLand: false,
        mode,
        life: 0,
        maxLife: 0.9,
        onLand: () => {
          ripplesRef.current.push({
            x: targetX,
            y: targetY + 4,
            radius: 10,
            maxRadius: 46,
            alpha: 0.52,
            color: mode === 'toss' ? '#c9a35a' : '#a8a29e',
          });
          if (mode === 'toss') {
            stagedWobbleRef.current = 1;
            pokerAudio.chipImpact(snapRef.current.stagedAmount > denom.value, 1.0);
          } else {
            if (stackIdx !== undefined) {
              stackWobbleRef.current[stackIdx] = 1;
            }
            const destCount = stackIdx !== undefined ? (snapRef.current.rack.counts[stackIdx] ?? 0) : 0;
            pokerAudio.chipImpact(destCount > 0, 0.78);
          }
        },
      });
    },
    []
  );

  const addDenomToStage = useCallback(
    (denomIndex: number, startX?: number, startY?: number, startZ = 18, vx = 0, vy = -170) => {
      const s = snapRef.current;
      if (!s.canAct) return;
      const denom = s.denoms[denomIndex];
      if (!denom || s.stagedAmount + denom.value > s.totalChips) return;
      const { rackPositions, stagedPos } = getLayout();
      const from = rackPositions[denomIndex];
      // Keep drop origin clamped near visible tray frame if dragged very far outside
      const sx = startX !== undefined ? Math.max(-18, Math.min(CANVAS_W + 18, startX)) : from.x;
      const sy = startY !== undefined ? Math.max(-18, Math.min(CANVAS_H + 18, startY)) : from.y - 12;
      spawnProjectile(
        denom,
        sx,
        sy,
        startZ,
        stagedPos.x,
        stagedPos.y - 8,
        vx,
        vy,
        'toss',
        denomIndex
      );
      stackWobbleRef.current[denomIndex] = 0.65;
      onStageChange(Math.min(s.totalChips, s.stagedAmount + denom.value));
    },
    [getLayout, onStageChange, spawnProjectile]
  );

  const removeLastStagedChip = useCallback(
    (startX?: number, startY?: number) => {
      const s = snapRef.current;
      if (s.stagedAmount <= 0) return;
      const { rackPositions, stagedPos } = getLayout();
      let chosenIdx = 0;
      for (let i = s.denoms.length - 1; i >= 0; i -= 1) {
        if ((s.staged.counts[i] ?? 0) > 0) {
          chosenIdx = i;
          break;
        }
      }
      const denom = s.denoms[chosenIdx];
      const next = Math.max(0, s.stagedAmount - denom.value);
      const sx = startX !== undefined ? Math.max(-18, Math.min(CANVAS_W + 18, startX)) : stagedPos.x;
      const sy = startY !== undefined ? Math.max(-18, Math.min(CANVAS_H + 18, startY)) : stagedPos.y - 8;
      spawnProjectile(
        denom,
        sx,
        sy,
        16,
        rackPositions[chosenIdx].x,
        rackPositions[chosenIdx].y - 8,
        -120,
        -90,
        'return',
        chosenIdx
      );
      onStageChange(next);
    },
    [getLayout, onStageChange, spawnProjectile]
  );

  const finishDrag = useCallback(
    (clientX: number, clientY: number, pointerId: number) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== pointerId) return;

      const { x, y } = toCanvasCoords(clientX, clientY);
      const elapsed = performance.now() - d.startTime;
      const distMoved = Math.hypot(x - d.startX, y - d.startY);
      const isQuickClick = elapsed < 220 && distMoved < 12;
      const { stagedPos, throwZoneY } = getLayout();

      if (d.source === 'rack') {
        const draggedToStage = Math.hypot(x - stagedPos.x, y - stagedPos.y) < 82;
        const flickedUpOrRight = y < throwZoneY || d.vy < -150 || x > CANVAS_W - 148;
        if (isQuickClick || draggedToStage || flickedUpOrRight) {
          addDenomToStage(
            d.denomIndex,
            x,
            y,
            d.z,
            Math.max(-340, Math.min(340, d.vx * 0.36)),
            Math.max(-340, Math.min(180, d.vy * 0.36))
          );
        } else {
          stackWobbleRef.current[d.denomIndex] = 0.72;
          pokerAudio.chipImpact(true, 0.58);
        }
      } else {
        const draggedLeftToRack = x < CANVAS_W - 152 || d.vx < -150;
        if (isQuickClick || draggedLeftToRack) {
          removeLastStagedChip(x, y);
        } else {
          stagedWobbleRef.current = 0.72;
          pokerAudio.chipImpact(true, 0.62);
        }
      }

      dragRef.current = null;
      setIsDraggingUI(false);
    },
    [addDenomToStage, getLayout, removeLastStagedChip, toCanvasCoords]
  );

  // Track active drag globally on window so dragging freely outside the tray never stalls or clips
  useEffect(() => {
    if (!isDraggingUI) return;

    const onWinMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      const { x, y } = toCanvasCoords(e.clientX, e.clientY);
      d.vx = (x - d.lastX) * 42;
      d.vy = (y - d.lastY) * 42;
      d.lastX = x;
      d.lastY = y;
      d.x = x;
      d.y = y;
      d.clientX = e.clientX;
      d.clientY = e.clientY;
      d.spin += d.vx * 0.00018;
    };

    const onWinUp = (e: PointerEvent) => {
      finishDrag(e.clientX, e.clientY, e.pointerId);
    };

    window.addEventListener('pointermove', onWinMove);
    window.addEventListener('pointerup', onWinUp);
    window.addEventListener('pointercancel', onWinUp);
    return () => {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinUp);
    };
  }, [finishDrag, isDraggingUI, toCanvasCoords]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = snapRef.current;
    if (!s.canAct) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    const hit = hitTest(x, y);
    if (!hit) return;

    e.preventDefault();
    pokerAudio.chipPickup();

    if (hit.zone === 'rack') {
      const denom = s.denoms[hit.index];
      dragRef.current = {
        denomIndex: hit.index,
        denom,
        x,
        y,
        clientX: e.clientX,
        clientY: e.clientY,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        vx: 0,
        vy: 0,
        z: 10,
        tiltX: 0,
        tiltY: 0,
        spin: 0.25 * hit.index,
        startTime: performance.now(),
        source: 'rack',
        pointerId: e.pointerId,
      };
      setIsDraggingUI(true);
    } else {
      let chosenIdx = 0;
      for (let i = s.denoms.length - 1; i >= 0; i -= 1) {
        if ((s.staged.counts[i] ?? 0) > 0) {
          chosenIdx = i;
          break;
        }
      }
      dragRef.current = {
        denomIndex: chosenIdx,
        denom: s.denoms[chosenIdx],
        x,
        y,
        clientX: e.clientX,
        clientY: e.clientY,
        lastX: x,
        lastY: y,
        startX: x,
        startY: y,
        vx: 0,
        vy: 0,
        z: 12,
        tiltX: 0,
        tiltY: 0,
        spin: 0,
        startTime: performance.now(),
        source: 'staged',
        pointerId: e.pointerId,
      };
      setIsDraggingUI(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current) return;
    const { x, y } = toCanvasCoords(e.clientX, e.clientY);
    hoverSlotRef.current = snapRef.current.canAct ? hitTest(x, y) : null;
  };

  // Main 60fps Canvas Physics Loop (renders tray + unclipped body-level drag overlay)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(CANVAS_W * dpr);
    canvas.height = Math.round(CANVAS_H * dpr);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const s = snapRef.current;
      const { rackBox, rackPositions, stagedPos } = getLayout();
      const dragging = dragRef.current;
      const hover = hoverSlotRef.current;

      // Subtle recessed tray rail background with generous top headroom
      ctx.save();
      const railGrad = ctx.createLinearGradient(0, rackBox.y, 0, rackBox.y + rackBox.h);
      railGrad.addColorStop(0, 'rgba(5, 8, 7, 0.42)');
      railGrad.addColorStop(0.55, 'rgba(8, 12, 10, 0.28)');
      railGrad.addColorStop(1, 'rgba(3, 5, 4, 0.38)');
      ctx.fillStyle = railGrad;
      ctx.strokeStyle = 'rgba(240, 234, 220, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(rackBox.x, rackBox.y, rackBox.w, rackBox.h, 18);
      ctx.fill();
      ctx.stroke();

      // Inner dark felt recess top shadow inside rack box
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(rackBox.x + 1, rackBox.y + 1, rackBox.w - 2, rackBox.h - 2, 17);
      ctx.stroke();

      // Subtle pressed felt betting circle on the right (sober antique brass tone)
      const stageActive = dragging?.source === 'rack' || s.stagedAmount > 0;
      ctx.fillStyle = stageActive ? 'rgba(184, 145, 76, 0.08)' : 'rgba(0, 0, 0, 0.22)';
      ctx.strokeStyle = stageActive ? 'rgba(201, 163, 90, 0.56)' : 'rgba(240, 234, 220, 0.16)';
      ctx.setLineDash(s.stagedAmount > 0 ? [] : [5, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(stagedPos.x, stagedPos.y + 6, 48, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      if (s.stagedAmount === 0) {
        ctx.fillStyle = stageActive ? 'rgba(217, 186, 121, 0.9)' : 'rgba(232, 226, 212, 0.44)';
        ctx.font = '700 10px "DM Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dragging?.source === 'rack' ? 'SUELTA' : 'APOSTAR', stagedPos.x, stagedPos.y + 6);
      }
      ctx.restore();

      // Update & draw ripples
      ripplesRef.current = ripplesRef.current.filter((r) => {
        r.radius += dt * 88;
        r.alpha -= dt * 1.85;
        if (r.alpha > 0.02) {
          drawRipple(ctx, r);
          return true;
        }
        return false;
      });

      // Decay stack wobbles (smooth damped bounce)
      for (let i = 0; i < 4; i += 1) {
        stackWobbleRef.current[i] *= Math.pow(0.032, dt);
        if (stackWobbleRef.current[i] < 0.01) stackWobbleRef.current[i] = 0;
      }
      stagedWobbleRef.current *= Math.pow(0.032, dt);
      if (stagedWobbleRef.current < 0.01) stagedWobbleRef.current = 0;

      // 1. Render real-time rack stacks (evenly spaced, zero clipping, progressive depth darkening)
      rackPositions.forEach((pos, idx) => {
        const denom = s.denoms[idx];
        const count = s.rack.counts[idx] ?? 0;
        const isGrabbedFromHere = dragging?.source === 'rack' && dragging.denomIndex === idx;
        const drawCount = Math.min(7, isGrabbedFromHere ? Math.max(0, count - 1) : count);
        const isHovered = s.canAct && !dragging && hover?.zone === 'rack' && hover.index === idx;
        const wob = stackWobbleRef.current[idx];

        if (drawCount === 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(240,234,220,0.12)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.ellipse(pos.x, pos.y + 2, CHIP_R * 0.9, CHIP_R * 0.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        for (let i = 0; i < drawCount; i += 1) {
          const isTop = i === drawCount - 1;
          const phase = ts * 0.028 + i * 0.6;
          const bounceZ = isTop ? Math.abs(Math.sin(phase * 1.15)) * wob * 4.5 : 0;
          const lift = (isHovered && isTop ? 7 : 0) + bounceZ;
          const jitterX = i === 0 ? 0 : i % 2 === 0 ? 0.55 : -0.55;
          const wobX = wob * Math.sin(phase) * (0.28 + i * 0.22) * 2.0;
          const wobTilt = wob * Math.sin(phase) * 0.085;
          const depthShade = Math.min(0.36, (drawCount - 1 - i) * 0.072);

          drawSculptedChip(ctx, {
            x: pos.x + jitterX + wobX,
            y: pos.y - i * 4.0,
            z: lift,
            radius: CHIP_R,
            tiltX: wobTilt,
            tiltY: isHovered && isTop ? -0.09 : 0,
            spin: idx * 0.45 + i * 0.2,
            denom,
            shadowOpacity: i === 0 ? 0.56 : 0.12,
            depthShade,
          });
        }

        // Exact chip count label cleanly below recessed rack box
        ctx.save();
        ctx.fillStyle = count > 0 ? 'rgba(235, 229, 216, 0.85)' : 'rgba(168, 162, 158, 0.36)';
        ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`×${count}`, pos.x, CANVAS_H - 6);
        ctx.restore();
      });

      // 2. Render staged bet stack inside betting circle
      if (s.stagedAmount > 0) {
        const layers: ChipDenom[] = [];
        for (let i = s.denoms.length - 1; i >= 0; i -= 1) {
          const c = Math.min(3, s.staged.counts[i] ?? 0);
          for (let j = 0; j < c; j += 1) {
            if (layers.length < 8) layers.push(s.denoms[i]);
          }
        }
        const isStagedHover = s.canAct && !dragging && hover?.zone === 'staged';
        const sw = stagedWobbleRef.current;

        layers.forEach((denom, i) => {
          const isTop = i === layers.length - 1;
          const phase = ts * 0.03 + i * 0.55;
          const bounceZ = isTop ? Math.abs(Math.sin(phase * 1.15)) * sw * 5.2 : 0;
          const jitterX = i === 0 ? 0 : i % 2 === 0 ? 0.8 : -0.8;
          const wobX = sw * Math.sin(phase) * (0.35 + i * 0.22) * 2.2;
          const wobTilt = sw * Math.sin(phase) * 0.095;
          const depthShade = Math.min(0.36, (layers.length - 1 - i) * 0.068);

          drawSculptedChip(ctx, {
            x: stagedPos.x + jitterX + wobX,
            y: stagedPos.y + 4 - i * 4.1,
            z: (isStagedHover && isTop ? 6 : 0) + bounceZ,
            radius: CHIP_R + 0.5,
            tiltX: wobTilt,
            tiltY: isStagedHover && isTop ? -0.09 : 0,
            spin: i * 0.38,
            denom,
            shadowOpacity: i === 0 ? 0.58 : 0.12,
            depthShade,
          });
        });

        // Staged value badge cleanly under circle
        ctx.save();
        ctx.fillStyle = '#d9ba79';
        ctx.font = '800 12px "Barlow Condensed", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(formatChips(s.stagedAmount), stagedPos.x, CANVAS_H - 5);
        ctx.restore();
      }

      // 3. Step & draw flying physics projectiles
      projectilesRef.current = projectilesRef.current.filter((proj) => {
        const done = stepPhysicsChip(proj, dt);
        drawSculptedChip(ctx, {
          x: proj.x,
          y: proj.y,
          z: proj.z,
          radius: CHIP_R + 1,
          tiltX: proj.tiltX,
          tiltY: proj.tiltY,
          spin: proj.spin,
          denom: proj.denom,
          shadowOpacity: 0.48,
        });
        return !done;
      });

      // 4. Draw actively dragged chip in the UNCLIPPED full-viewport portal canvas
      const overlay = overlayCanvasRef.current;
      if (overlay) {
        const octx = overlay.getContext('2d');
        if (octx) {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const targetW = Math.round(vw * dpr);
          const targetH = Math.round(vh * dpr);
          if (overlay.width !== targetW || overlay.height !== targetH) {
            overlay.width = targetW;
            overlay.height = targetH;
          }
          octx.setTransform(dpr, 0, 0, dpr, 0, 0);
          octx.clearRect(0, 0, vw, vh);

          if (dragging) {
            dragging.z += (26 - dragging.z) * Math.min(1, dt * 18);
            const targetTiltX = Math.max(-0.46, Math.min(0.46, dragging.vx * 0.0014));
            const targetTiltY = Math.max(-0.36, Math.min(0.36, dragging.vy * 0.0012));
            dragging.tiltX += (targetTiltX - dragging.tiltX) * Math.min(1, dt * 16);
            dragging.tiltY += (targetTiltY - dragging.tiltY) * Math.min(1, dt * 16);
            dragging.vx *= Math.pow(0.05, dt);
            dragging.vy *= Math.pow(0.05, dt);

            const rect = canvas.getBoundingClientRect();
            const scale = rect.width > 0 ? rect.width / CANVAS_W : 1;

            drawSculptedChip(octx, {
              x: dragging.clientX,
              y: dragging.clientY + 6 * scale,
              z: dragging.z * scale,
              radius: (CHIP_R + 2.2) * scale,
              tiltX: dragging.tiltX,
              tiltY: dragging.tiltY,
              spin: dragging.spin,
              denom: dragging.denom,
              shadowOpacity: 0.44,
            });
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [getLayout]);

  return (
    <>
      <div
        ref={containerRef}
        className={`relative overflow-visible flex items-center gap-2 sm:gap-3 transition-opacity duration-200 ${
          canAct ? 'opacity-100' : 'opacity-60'
        }`}
      >
        <div className="relative overflow-visible flex flex-col items-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => {
              hoverSlotRef.current = null;
            }}
            style={{ width: CANVAS_W, height: CANVAS_H, maxWidth: '100%' }}
            className={`touch-none select-none overflow-visible ${
              !canAct
                ? 'cursor-default'
                : isDraggingUI
                ? 'cursor-grabbing'
                : 'cursor-grab'
            }`}
            aria-label="Bandeja de fichas interactiva con física"
          />

          {/* Quick staged bet controls nestled cleanly inside the generous top headroom */}
          {stagedAmount > 0 && canAct ? (
            <div className="absolute right-1 top-1 flex items-center gap-1.5 z-20 animate-modal-in">
              <button
                type="button"
                onClick={() => {
                  pokerAudio.chipImpact(true, 0.72);
                  onClearStaged();
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#111514]/95 hover:bg-[#1a201e] border border-white/12 text-[11px] font-semibold text-stone-200 transition-colors"
                title="Devolver fichas a tu pila"
              >
                <Undo2 className="w-3 h-3" />
                Devolver
              </button>
              <button
                type="button"
                onClick={onCommitStaged}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#b8893c] hover:bg-[#c89646] text-[#14110c] font-display font-extrabold text-xs uppercase tracking-wide shadow-md transition-colors whitespace-nowrap"
              >
                <Send className="w-3 h-3" />
                {stagedAmount >= totalChips
                  ? 'Lanzar All-In'
                  : stagedAmount === toCall && toCall > 0
                  ? `Igualar ${formatShortChips(stagedAmount)}`
                  : `Apostar ${formatShortChips(stagedAmount)}`}
              </button>
            </div>
          ) : (
            <div className="text-[10px] font-medium text-stone-300/40 mt-0.5 pointer-events-none select-none">
              {canAct
                ? 'Arrastra o toca una ficha para armar tu apuesta'
                : 'Tu pila de fichas en tiempo real'}
            </div>
          )}
        </div>
      </div>

      {/* Body-level unclipped drag overlay canvas so dragged chips float cleanly above all containers */}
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
