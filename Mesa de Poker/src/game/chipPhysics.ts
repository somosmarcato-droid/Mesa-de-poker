import { ChipDenom } from './chipDenominations';

export interface ChipRenderParams {
  x: number;
  y: number;
  z?: number; // height off felt in px (0 = resting)
  radius: number;
  tiltX?: number; // -0.45 .. 0.45 horizontal banking
  tiltY?: number; // -0.45 .. 0.45 pitch forward/back
  spin?: number; // radians
  denom: ChipDenom;
  lightX?: number; // -1 .. 1
  lightY?: number; // -1 .. 1
  shadowOpacity?: number;
  depthShade?: number; // 0..0.55 progressive darkening for lower chips in a stack
  isHovered?: boolean;
  isGrabbed?: boolean;
}

export interface RippleEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

// Cached procedural compressed-clay grain pattern so chips read tactile & matte (zero flat vector look)
let cachedClayPattern: CanvasPattern | null = null;
let clayPatternAttempted = false;

function getClayGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (clayPatternAttempted) return cachedClayPattern;
  clayPatternAttempted = true;
  if (typeof document === 'undefined') return null;
  try {
    const off = document.createElement('canvas');
    off.width = 48;
    off.height = 48;
    const octx = off.getContext('2d');
    if (!octx) return null;
    for (let i = 0; i < 240; i += 1) {
      const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const s2 = Math.sin((i + 1) * 78.233) * 19341.1273;
      const px = (s1 - Math.floor(s1)) * 48;
      const py = (s2 - Math.floor(s2)) * 48;
      const isLight = i % 3 === 0;
      octx.fillStyle = isLight ? 'rgba(248, 243, 232, 0.055)' : 'rgba(10, 8, 6, 0.065)';
      octx.fillRect(px, py, 1.2, 1.2);
    }
    cachedClayPattern = ctx.createPattern(off, 'repeat');
  } catch {
    cachedClayPattern = null;
  }
  return cachedClayPattern;
}

/**
 * Helper to trace a curved edge-spot polygon flush along the front cylindrical side wall
 * so edge spots follow the real elliptical arc with zero jagged corners or cuts.
 */
function traceCurvedSideSpot(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  thickness: number,
  a0: number,
  a1: number
): void {
  const steps = Math.max(4, Math.ceil((a1 - a0) / 0.06));
  ctx.beginPath();
  for (let s = 0; s <= steps; s += 1) {
    const a = a0 + ((a1 - a0) * s) / steps;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry - 0.5;
    if (s === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let s = steps; s >= 0; s -= 1) {
    const a = a0 + ((a1 - a0) * s) / steps;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry + thickness + 1;
    ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Draws a hyper-realistic, matte clay casino chip directly on Canvas 2D:
 * - Fluted/ribbed milled side edge with alternating groove shadows & ridges
 * - Seamless edge spots curving continuously across top face and side wall
 * - Subtle procedural clay grain, recessed inner ring, crisp matte center inlay
 * - Progressive stack darkening (depthShade) and natural contact shadow (zero neon halo)
 */
export function drawSculptedChip(ctx: CanvasRenderingContext2D, p: ChipRenderParams): void {
  const {
    x,
    y,
    z = 0,
    radius,
    tiltX = 0,
    tiltY = 0,
    spin = 0,
    denom,
    shadowOpacity = 0.48,
    depthShade = 0,
  } = p;

  const clampedTiltX = Math.max(-0.48, Math.min(0.48, tiltX));
  const clampedTiltY = Math.max(-0.42, Math.min(0.42, tiltY));
  const clampedShade = Math.max(0, Math.min(0.55, depthShade));

  // Oblique camera perspective factor (~34-46deg depending on pitch)
  const squash = Math.max(0.48, Math.min(0.75, 0.58 + clampedTiltY * 0.24));
  const rx = radius * (1 + Math.min(0.14, z * 0.0042));
  const ry = rx * squash;
  const thickness = Math.max(4.8, rx * (0.295 + Math.abs(clampedTiltY) * 0.09));

  // Lift offset moves chip upward toward viewer
  const drawX = x;
  const drawY = y - z * 0.92;

  ctx.save();

  // 1. Soft, height-coupled grounded contact shadow (never a neon ring or glow)
  if (shadowOpacity > 0.01) {
    const shScale = 1 + z * 0.011;
    const shOffsetX = 1.6 + z * 0.36 - clampedTiltX * 7;
    const shOffsetY = thickness + 2.2 + z * 0.34;
    const shAlpha = Math.max(0.06, shadowOpacity * Math.max(0.28, 1 - z * 0.013));

    ctx.save();
    ctx.translate(x + shOffsetX, y + shOffsetY);
    ctx.scale(1, squash * 0.9);
    const shGrad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx * 1.18 * shScale);
    shGrad.addColorStop(0, `rgba(0,0,0,${shAlpha.toFixed(3)})`);
    shGrad.addColorStop(0.58, `rgba(0,0,0,${(shAlpha * 0.5).toFixed(3)})`);
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.18 * shScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Move to chip center and apply subtle velocity banking angle
  ctx.translate(drawX, drawY);
  ctx.rotate(clampedTiltX * 0.34);

  const spotCount = 6;
  const spotHalfWidth = 0.165;

  // 2. Extruded 3D Cylindrical Side Wall with directional matte lighting
  const sideGrad = ctx.createLinearGradient(-rx, 0, rx, 0);
  sideGrad.addColorStop(0, denom.edgeDark);
  sideGrad.addColorStop(0.2, denom.edge);
  sideGrad.addColorStop(0.42, denom.face);
  sideGrad.addColorStop(0.54, denom.faceLight);
  sideGrad.addColorStop(0.76, denom.edge);
  sideGrad.addColorStop(1, denom.edgeDark);

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI, false);
  ctx.lineTo(-rx, thickness);
  ctx.ellipse(0, thickness, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fillStyle = sideGrad;
  ctx.fill();

  // Clip side wall for curved edge spots, fluted clay grooves, and ambient occlusion
  ctx.save();
  ctx.clip();

  // 6 authentic molded clay edge spots curved smoothly along the visible front wall
  for (let i = 0; i < spotCount; i += 1) {
    const raw = (i * Math.PI * 2) / spotCount + spin;
    const norm = ((raw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // Check overlap with front arc [0 .. PI] accounting for wrap near 0 / 2PI
    const candidates = [norm, norm - Math.PI * 2];
    for (const c of candidates) {
      if (c + spotHalfWidth > 0 && c - spotHalfWidth < Math.PI) {
        const a0 = Math.max(0, c - spotHalfWidth);
        const a1 = Math.min(Math.PI, c + spotHalfWidth);
        if (a1 - a0 > 0.01) {
          const midA = (a0 + a1) * 0.5;
          const rimLight = 0.62 + Math.sin(midA) * 0.36;
          traceCurvedSideSpot(ctx, rx, ry, thickness, a0, a1);
          ctx.fillStyle = denom.spot;
          ctx.globalAlpha = rimLight;
          ctx.fill();

          // Tiny vertical edge-spot seam lines for molded clay realism
          ctx.strokeStyle = 'rgba(0,0,0,0.22)';
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * ry);
          ctx.lineTo(Math.cos(a0) * rx, Math.sin(a0) * ry + thickness);
          ctx.moveTo(Math.cos(a1) * rx, Math.sin(a1) * ry);
          ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * ry + thickness);
          ctx.stroke();
        }
      }
    }
  }
  ctx.globalAlpha = 1;

  // Fine fluted / ribbed vertical clay knurling along the curved rim
  const fluteCount = Math.max(20, Math.round(rx * 1.15));
  for (let k = 1; k < fluteCount; k += 1) {
    const a = (k * Math.PI) / fluteCount;
    const fx = Math.cos(a) * rx;
    const fy = Math.sin(a) * ry;
    const vis = 0.35 + Math.sin(a) * 0.65;

    ctx.strokeStyle = `rgba(0,0,0,${(0.24 * vis).toFixed(3)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy + thickness);
    ctx.stroke();

    // Adjacent faint highlight ridge makes each flute read with 3D relief
    ctx.strokeStyle = `rgba(255,248,232,${(0.11 * vis).toFixed(3)})`;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(fx + 0.65, fy);
    ctx.lineTo(fx + 0.65, fy + thickness);
    ctx.stroke();
  }

  // Soft side-wall curvature shading (top chamfer lip + bottom shadow crease)
  const wallVShade = ctx.createLinearGradient(0, 0, 0, thickness + ry);
  wallVShade.addColorStop(0, 'rgba(255,248,232,0.08)');
  wallVShade.addColorStop(0.28, 'rgba(0,0,0,0)');
  wallVShade.addColorStop(0.8, 'rgba(0,0,0,0.22)');
  wallVShade.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = wallVShade;
  ctx.fillRect(-rx - 1, 0, rx * 2 + 2, thickness + ry + 1);

  // Subtle side-to-side shadow falloff to accentuate cylinder roundness
  const cylShade = ctx.createLinearGradient(-rx, 0, rx, 0);
  cylShade.addColorStop(0, 'rgba(0,0,0,0.34)');
  cylShade.addColorStop(0.22, 'rgba(0,0,0,0.04)');
  cylShade.addColorStop(0.5, 'rgba(255,250,240,0.06)');
  cylShade.addColorStop(0.82, 'rgba(0,0,0,0.08)');
  cylShade.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = cylShade;
  ctx.fillRect(-rx - 1, 0, rx * 2 + 2, thickness + ry + 1);

  if (clampedShade > 0.005) {
    ctx.fillStyle = `rgba(6,5,4,${(clampedShade * 0.92).toFixed(3)})`;
    ctx.fillRect(-rx - 1, 0, rx * 2 + 2, thickness + ry + 1);
  }
  ctx.restore();

  // Crisp bottom rim seam dividing stacked chips cleanly
  ctx.strokeStyle = 'rgba(0,0,0,0.52)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, thickness, rx, ry, 0, 0, Math.PI, false);
  ctx.stroke();

  // 3. Top Face — matte clay body clipped tightly so edge spots never jut out
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  const hlX = -rx * 0.3 + clampedTiltX * rx * 0.6;
  const hlY = -ry * 0.32 + clampedTiltY * ry * 0.5;
  const topGrad = ctx.createRadialGradient(hlX, hlY, rx * 0.08, 0, 0, rx * 1.15);
  topGrad.addColorStop(0, denom.faceLight);
  topGrad.addColorStop(0.56, denom.face);
  topGrad.addColorStop(1, denom.edgeDark);

  ctx.fillStyle = topGrad;
  ctx.fillRect(-rx - 1, -ry - 1, rx * 2 + 2, ry * 2 + 2);

  // Subtle top-face perspective scaling for circular inlays & typography
  ctx.save();
  ctx.scale(1, squash);

  // 6 seamlessly integrated top edge spots aligned to exact side-wall angles & half-width
  for (let i = 0; i < spotCount; i += 1) {
    const angle = (i * Math.PI * 2) / spotCount + spin;
    ctx.fillStyle = denom.spot;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 1.03, angle - spotHalfWidth, angle + spotHalfWidth, false);
    ctx.arc(0, 0, rx * 0.69, angle + spotHalfWidth, angle - spotHalfWidth, true);
    ctx.closePath();
    ctx.fill();

    // Very subtle radial bevel line flanking each clay wedge
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle - spotHalfWidth) * rx * 0.69, Math.sin(angle - spotHalfWidth) * rx * 0.69);
    ctx.lineTo(Math.cos(angle - spotHalfWidth) * rx * 1.03, Math.sin(angle - spotHalfWidth) * rx * 1.03);
    ctx.moveTo(Math.cos(angle + spotHalfWidth) * rx * 0.69, Math.sin(angle + spotHalfWidth) * rx * 0.69);
    ctx.lineTo(Math.cos(angle + spotHalfWidth) * rx * 1.03, Math.sin(angle + spotHalfWidth) * rx * 1.03);
    ctx.stroke();
  }

  // Outer chamfered clay track ridge
  ctx.strokeStyle = 'rgba(255,248,232,0.18)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  // Molded recessed groove ring framing the inner matte inlay
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.69, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,248,232,0.14)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.655, 0, Math.PI * 2);
  ctx.stroke();

  // Matte recessed center inlay medallion
  const inlayR = rx * 0.625;
  const inlayGrad = ctx.createRadialGradient(-inlayR * 0.25, -inlayR * 0.25, inlayR * 0.05, 0, 0, inlayR * 1.15);
  inlayGrad.addColorStop(0, denom.inlay);
  inlayGrad.addColorStop(1, denom.inlay);
  ctx.fillStyle = inlayGrad;
  ctx.beginPath();
  ctx.arc(0, 0, inlayR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle recessed upper-lip inner shadow inside the inlay medallion
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0.7, inlayR - 0.7, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Clean classic inlay border ring
  ctx.strokeStyle = denom.inlayBorder;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.555, 0, Math.PI * 2);
  ctx.stroke();

  // Ultra-fine dotted inner casino security ring
  ctx.strokeStyle = denom.inlayBorder;
  ctx.globalAlpha = 0.42;
  ctx.lineWidth = 0.85;
  ctx.setLineDash([1.8, 3.0]);
  ctx.beginPath();
  ctx.arc(0, 0, rx * 0.485, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  // Crisp legible denomination molded in the clean center
  ctx.fillStyle = denom.text;
  const fontSize = Math.max(
    8,
    Math.round(rx * (denom.label.length >= 4 ? 0.34 : denom.label.length === 3 ? 0.42 : 0.49))
  );
  ctx.font = `800 ${fontSize}px "Barlow Condensed", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(denom.label, 0, 0.8);
  ctx.restore();

  // Compressed clay matte micro-texture overlay
  const clayPat = getClayGrainPattern(ctx);
  if (clayPat) {
    ctx.fillStyle = clayPat;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  }

  // Subtle progressive ambient occlusion darkening for lower chips in a stack
  if (clampedShade > 0.005) {
    ctx.fillStyle = `rgba(6,5,4,${clampedShade.toFixed(3)})`;
    ctx.fillRect(-rx - 1, -ry - 1, rx * 2 + 2, ry * 2 + 2);
  }

  ctx.restore();

  // 4. Soft satin upper rim bevel (restrained matte light, zero glossy plastic glare)
  ctx.strokeStyle = 'rgba(255,248,232,0.28)';
  ctx.lineWidth = 0.95;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(
    0,
    -0.15,
    rx * 0.98,
    ry * 0.97,
    0,
    Math.PI * 1.1 + clampedTiltX * 0.45,
    Math.PI * 1.72 + clampedTiltX * 0.45
  );
  ctx.stroke();

  // Fine dark outer rim line separating chip cleanly from adjacent background
  ctx.strokeStyle = 'rgba(0,0,0,0.34)';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function drawRipple(ctx: CanvasRenderingContext2D, r: RippleEffect): void {
  if (r.alpha <= 0.01) return;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.scale(1, 0.56);
  ctx.strokeStyle = r.color;
  ctx.globalAlpha = r.alpha;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export interface PhysicsProjectileChip {
  id: number;
  denom: ChipDenom;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetX: number;
  targetY: number;
  tiltX: number;
  tiltY: number;
  spin: number;
  vSpin: number;
  settled: boolean;
  onLand?: () => void;
  hasNotifiedLand: boolean;
  mode: 'toss' | 'return';
  life: number;
  maxLife: number;
}

/**
 * Steps a thrown/returning chip with spring-gravity feel, air drag, and damped felt bounce.
 */
export function stepPhysicsChip(chip: PhysicsProjectileChip, dt: number): boolean {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  chip.life += safeDt;

  const springK = chip.mode === 'return' ? 42 : 28;
  const damping = chip.mode === 'return' ? 8.4 : 6.4;

  const dx = chip.targetX - chip.x;
  const dy = chip.targetY - chip.y;
  chip.vx += (dx * springK - chip.vx * damping) * safeDt;
  chip.vy += (dy * springK - chip.vy * damping) * safeDt;
  chip.x += chip.vx * safeDt;
  chip.y += chip.vy * safeDt;

  // Vertical gravity & damped micro-bounce
  chip.vz -= 660 * safeDt;
  chip.z += chip.vz * safeDt;
  if (chip.z <= 0) {
    chip.z = 0;
    if (Math.abs(chip.vz) > 42) {
      chip.vz = -chip.vz * 0.36;
      chip.vSpin *= 0.62;
      if (!chip.hasNotifiedLand) {
        chip.hasNotifiedLand = true;
        chip.onLand?.();
      }
    } else {
      chip.vz = 0;
    }
  }

  // Velocity-coupled banking tilt for tactile 3D feel
  const desiredTiltX = Math.max(-0.42, Math.min(0.42, chip.vx * 0.0014));
  const desiredTiltY = Math.max(-0.32, Math.min(0.32, chip.vy * 0.0011));
  chip.tiltX += (desiredTiltX - chip.tiltX) * Math.min(1, safeDt * 16);
  chip.tiltY += (desiredTiltY - chip.tiltY) * Math.min(1, safeDt * 16);
  chip.spin += chip.vSpin * safeDt;
  chip.vSpin *= Math.max(0, 1 - safeDt * 3.5);

  const dist = Math.hypot(dx, dy);
  const done = (dist < 2.2 && chip.z < 1 && Math.abs(chip.vz) < 22) || chip.life >= chip.maxLife;
  if (done) {
    chip.settled = true;
  }
  return done;
}
