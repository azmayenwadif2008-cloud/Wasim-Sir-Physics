export interface Vec2 {
  x: number;
  y: number;
}

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) {
    if (val === Infinity) return max;
    if (val === -Infinity) return min;
    return min;
  }
  return Math.min(max, Math.max(min, val));
}

export function prepareCanvas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const rawDpr = window.devicePixelRatio || 1;
  const maxDpr = window.innerWidth < 768 ? 1.25 : 1.5;
  const dpr = Math.min(rawDpr, maxDpr);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return null;
  const targetW = Math.floor(width * dpr);
  const targetH = Math.floor(height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

export function getPointerPos(
  canvas: HTMLCanvasElement,
  ev: PointerEvent | React.PointerEvent<HTMLCanvasElement>,
): Vec2 {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top,
  };
}

export function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  step = 32,
  isLight = false,
) {
  ctx.save();
  ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.07)' : 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < width; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
  }
  for (let y = step; y < height; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLabBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  theme: 'light' | 'dark',
  variant: 'lab' | 'sky' | 'space' | 'blueprint' = 'lab',
) {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  if (variant === 'space') {
    grad.addColorStop(0, '#040712');
    grad.addColorStop(1, '#0C162D');
  } else if (theme === 'light') {
    if (variant === 'sky') {
      grad.addColorStop(0, '#CBEAFE');
      grad.addColorStop(0.65, '#EBF7FF');
      grad.addColorStop(1, '#F8FCFF');
    } else if (variant === 'blueprint') {
      grad.addColorStop(0, '#F1F5F9');
      grad.addColorStop(1, '#E2E8F0');
    } else {
      grad.addColorStop(0, '#F8FAFC');
      grad.addColorStop(1, '#EEF2F7');
    }
  } else {
    if (variant === 'sky') {
      grad.addColorStop(0, '#0A1628');
      grad.addColorStop(0.65, '#11223B');
      grad.addColorStop(1, '#19304E');
    } else {
      grad.addColorStop(0, '#0B101B');
      grad.addColorStop(1, '#121927');
    }
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

export function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  lineWidth = 2.5,
  headSize = 9,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ang = Math.atan2(dy, dx);
  const effectiveHead = Math.min(headSize, len * 0.45);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - effectiveHead * 0.65 * Math.cos(ang), y2 - effectiveHead * 0.65 * Math.sin(ang));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - effectiveHead * Math.cos(ang - 0.45),
    y2 - effectiveHead * Math.sin(ang - 0.45),
  );
  ctx.lineTo(
    x2 - effectiveHead * Math.cos(ang + 0.45),
    y2 - effectiveHead * Math.sin(ang + 0.45),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  color: string,
  canvasWidth: number,
  canvasHeight: number,
  isLight = false,
) {
  ctx.save();
  ctx.font = '600 10.5px "IBM Plex Mono", monospace';
  const tw = ctx.measureText(text).width;
  const bw = tw + 12;
  const bh = 18;
  const x = clamp(cx - bw / 2, 6, Math.max(6, canvasWidth - bw - 6));
  const y = clamp(cy - bh / 2, 6, Math.max(6, canvasHeight - bh - 6));
  ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.92)' : 'rgba(10, 14, 24, 0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, bh, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isLight && color === '#F8FAFC' ? '#0F172A' : color;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 6, y + bh / 2 + 0.5);
  ctx.restore();
}

export function drawDragHandle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  active = false,
  radius = 8,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, active ? radius + 4 : radius + 2, 0, Math.PI * 2);
  ctx.fillStyle = active ? `${color}55` : `${color}28`;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

export function drawEnergyBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bars: { label: string; fraction: number; color: string }[],
  isLight = false,
  title = 'শক্তি',
) {
  ctx.save();
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(11,16,27,0.82)';
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.16)' : 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isLight ? '#334155' : '#CBD5E1';
  ctx.font = '600 10px "IBM Plex Mono", monospace';
  ctx.fillText(title, x + 8, y + 15);

  const plotTop = y + 24;
  const plotBottom = y + h - 22;
  const maxBarH = Math.max(24, plotBottom - plotTop);
  const slotW = (w - 16) / Math.max(1, bars.length);
  const barW = Math.min(20, Math.max(10, slotW - 8));

  bars.forEach((b, idx) => {
    const bx = x + 8 + idx * slotW + (slotW - barW) / 2;
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(bx, plotTop, barW, maxBarH, 3);
    ctx.fill();

    const f = clamp(b.fraction, 0, 1);
    const bh = maxBarH * f;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(bx, plotBottom - bh, barW, bh, 3);
    ctx.fill();

    ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, bx + barW / 2, plotBottom + 12);
  });
  ctx.textAlign = 'left';
  ctx.restore();
}

export function playSoftSound(freq = 440, duration = 0.08, type: OscillatorType = 'triangle', volume = 0.08) {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, (duration + 0.1) * 1000);
  } catch {
    // Audio unavailable
  }
}

export function playHitChime() {
  playSoftSound(523.25, 0.12, 'triangle', 0.1);
  window.setTimeout(() => playSoftSound(659.25, 0.14, 'triangle', 0.1), 80);
  window.setTimeout(() => playSoftSound(783.99, 0.22, 'triangle', 0.1), 160);
}

/* ============================================================================
   Realistic PhET Material & Scenery Helpers
   ============================================================================ */
export function drawSoftCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  alpha = 0.85,
  isLight = true,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = isLight ? `rgba(255,255,255,${alpha})` : `rgba(148,163,184,${alpha * 0.22})`;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.arc(18, -8, 22, 0, Math.PI * 2);
  ctx.arc(40, -3, 18, 0, Math.PI * 2);
  ctx.arc(54, 5, 13, 0, Math.PI * 2);
  ctx.arc(-15, 6, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRollingHills(
  ctx: CanvasRenderingContext2D,
  width: number,
  groundY: number,
  isLight: boolean,
) {
  ctx.save();
  // Distant hazy mountain range
  ctx.fillStyle = isLight ? 'rgba(148,163,184,0.28)' : 'rgba(30,41,59,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.quadraticCurveTo(width * 0.18, groundY - 76, width * 0.38, groundY - 26);
  ctx.quadraticCurveTo(width * 0.62, groundY - 88, width * 0.82, groundY - 32);
  ctx.quadraticCurveTo(width * 0.94, groundY - 62, width, groundY - 18);
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  // Midground green hills
  const hillGrad = ctx.createLinearGradient(0, groundY - 46, 0, groundY);
  if (isLight) {
    hillGrad.addColorStop(0, '#86EFAC');
    hillGrad.addColorStop(1, '#4ADE80');
  } else {
    hillGrad.addColorStop(0, '#14532D');
    hillGrad.addColorStop(1, '#052E16');
  }
  ctx.fillStyle = hillGrad;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.quadraticCurveTo(width * 0.25, groundY - 34, width * 0.52, groundY - 12);
  ctx.quadraticCurveTo(width * 0.78, groundY - 44, width, groundY - 10);
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawContactShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.28,
) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 3.2) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#F8FAFC');
  g.addColorStop(0.5, '#94A3B8');
  g.addColorStop(1, '#334155');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.5)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y - r * 0.2);
  ctx.lineTo(x + r * 0.55, y + r * 0.2);
  ctx.stroke();
  ctx.restore();
}

export function drawGlassSheen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.08)');
  g.addColorStop(0.75, 'rgba(255,255,255,0)');
  g.addColorStop(0.92, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

