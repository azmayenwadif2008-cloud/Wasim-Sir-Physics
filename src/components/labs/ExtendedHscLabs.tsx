import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  clamp,
  drawArrow,
  drawBadge,
  drawBolt,
  drawContactShadow,
  drawDragHandle,
  drawEnergyBars,
  drawGlassSheen,
  drawGrid,
  drawLabBackdrop,
  drawRollingHills,
  drawSoftCloud,
  getPointerPos,
  playSoftSound,
  prepareCanvas,
} from './labCanvasUtils';
import { LabParamControl, LabShell, useLabStageTheme } from './LabShell';

/* ============================================================================
   Chapter 02 Sub-Lab C: Vector Dot & Cross Product (2 Draggable Vectors!)
   ============================================================================ */
export function VectorProductLab() {
  const [vecA, setVecA] = useState({ x: 5.5, y: 1.5 });
  const [vecB, setVecB] = useState({ x: 2.0, y: 4.5 });
  const [mode, setMode] = useState<'cross' | 'dot'>('cross');
  const [dragTarget, setDragTarget] = useState<'none' | 'a' | 'b'>('none');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef({ ox: 120, oy: 260, scale: 36 });
  const theme = useLabStageTheme();

  const metrics = useMemo(() => {
    const magA = Math.hypot(vecA.x, vecA.y);
    const magB = Math.hypot(vecB.x, vecB.y);
    const dot = vecA.x * vecB.x + vecA.y * vecB.y;
    const crossZ = vecA.x * vecB.y - vecA.y * vecB.x;
    const cosT = magA * magB > 1e-4 ? clamp(dot / (magA * magB), -1, 1) : 1;
    const thetaDeg = (Math.acos(cosT) * 180) / Math.PI;
    const projBOnA = magA > 1e-4 ? dot / magA : 0;
    return { magA, magB, dot, crossZ, thetaDeg, projBOnA };
  }, [vecA, vecB]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'blueprint');
    drawGrid(ctx, width, height, 32, isLight);

    const ox = Math.max(64, width * 0.28);
    const oy = height * 0.72;
    const scale = clamp(Math.min(width, height) / 11, 24, 46);
    viewRef.current = { ox, oy, scale };

    // Axes
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.45)' : 'rgba(226,232,240,0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, oy);
    ctx.lineTo(width - 20, oy);
    ctx.moveTo(ox, 20);
    ctx.lineTo(ox, height - 20);
    ctx.stroke();

    const ax = ox + vecA.x * scale;
    const ay = oy - vecA.y * scale;
    const bx = ox + vecB.x * scale;
    const by = oy - vecB.y * scale;
    const sx = ox + (vecA.x + vecB.x) * scale;
    const sy = oy - (vecA.y + vecB.y) * scale;

    if (mode === 'cross') {
      // Shaded parallelogram representing |A × B| area
      const polyGrad = ctx.createLinearGradient(ox, oy, sx, sy);
      polyGrad.addColorStop(0, metrics.crossZ >= 0 ? 'rgba(16,185,129,0.26)' : 'rgba(244,63,94,0.26)');
      polyGrad.addColorStop(1, metrics.crossZ >= 0 ? 'rgba(56,189,248,0.18)' : 'rgba(251,146,60,0.18)');
      ctx.fillStyle = polyGrad;
      ctx.strokeStyle = metrics.crossZ >= 0 ? '#10B981' : '#F43F5E';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ax, ay);
      ctx.lineTo(sx, sy);
      ctx.lineTo(bx, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      drawBadge(
        ctx,
        (ox + sx) / 2,
        (oy + sy) / 2,
        `ক্ষেত্রফল = ${Math.abs(metrics.crossZ).toFixed(1)}`,
        metrics.crossZ >= 0 ? '#10B981' : '#E11D48',
        width,
        height,
        isLight,
      );
    } else {
      // Dot product projection of B onto A
      const unitAx = metrics.magA > 1e-4 ? vecA.x / metrics.magA : 1;
      const unitAy = metrics.magA > 1e-4 ? vecA.y / metrics.magA : 0;
      const px = ox + metrics.projBOnA * unitAx * scale;
      const py = oy - metrics.projBOnA * unitAy * scale;

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);

      drawBadge(ctx, (ox + px) / 2, (oy + py) / 2 + 18, `B cosθ = ${metrics.projBOnA.toFixed(2)}`, '#D97706', width, height, isLight);
    }

    // Angle arc between A and B
    const angA = Math.atan2(-vecA.y, vecA.x);
    const angB = Math.atan2(-vecB.y, vecB.x);
    let diff = angB - angA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ctx.strokeStyle = '#7C3AED';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ox, oy, 34, angA, angA + diff, diff < 0);
    ctx.stroke();
    drawBadge(
      ctx,
      ox + Math.cos(angA + diff / 2) * 52,
      oy + Math.sin(angA + diff / 2) * 52,
      `${metrics.thetaDeg.toFixed(0)}°`,
      '#7C3AED',
      width,
      height,
      isLight,
    );

    // Vectors A and B
    drawArrow(ctx, ox, oy, ax, ay, '#0284C7', 3.2, 9);
    drawArrow(ctx, ox, oy, bx, by, '#E11D48', 3.2, 9);
    drawBolt(ctx, ox, oy, 4.5);

    drawDragHandle(ctx, ax, ay, '#0284C7', dragTarget === 'a', 8);
    drawDragHandle(ctx, bx, by, '#E11D48', dragTarget === 'b', 8);

    drawBadge(ctx, ax, ay - 20, `A (${vecA.x.toFixed(1)}, ${vecA.y.toFixed(1)})`, '#0284C7', width, height, isLight);
    drawBadge(ctx, bx, by - 20, `B (${vecB.x.toFixed(1)}, ${vecB.y.toFixed(1)})`, '#E11D48', width, height, isLight);

    // Right-hand rule direction badge
    drawBadge(
      ctx,
      width - 102,
      26,
      mode === 'cross'
        ? metrics.crossZ >= 0
          ? '⊙ দিক: +k̂ (বাইরে)'
          : '⊗ দিক: −k̂ (ভেতরে)'
        : `A · B = ${metrics.dot.toFixed(2)}`,
      mode === 'cross' ? '#10B981' : '#F59E0B',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [vecA, vecB, mode, dragTarget, metrics, theme]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>, which: 'a' | 'b') => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerPos(canvas, e);
    const { ox, oy, scale } = viewRef.current;
    const vx = clamp(Math.round(((x - ox) / scale) * 2) / 2, -3, 9);
    const vy = clamp(Math.round(((oy - y) / scale) * 2) / 2, -2, 6.5);
    if (which === 'a') setVecA({ x: vx, y: vy });
    else setVecB({ x: vx, y: vy });
  };

  return (
    <LabShell
      formula={mode === 'cross' ? '|A × B| = AB sinθ' : 'A · B = AB cosθ'}
      symbolGuide="A, B = দুটি ভেক্টর · θ = মধ্যবর্তী কোণ · A×B = সামান্তরিকের ক্ষেত্রফল"
      dragHint="নীল (A) বা লাল (B) তীরের মাথা ধরে যেকোনো দিকে ঘোরাও"
      extraHeaderAction={
        <div className="flex rounded-md overflow-hidden border border-[#2E384E] text-[10.5px]">
          <button
            type="button"
            onClick={() => setMode('cross')}
            className={`px-2 py-1 cursor-pointer ${mode === 'cross' ? 'bg-emerald-400 text-[#05140C] font-bold' : 'bg-[#191F2E] text-slate-300'}`}
          >
            ক্রস (×)
          </button>
          <button
            type="button"
            onClick={() => setMode('dot')}
            className={`px-2 py-1 cursor-pointer ${mode === 'dot' ? 'bg-amber-400 text-[#14110A] font-bold' : 'bg-[#191F2E] text-slate-300'}`}
          >
            ডট (·)
          </button>
        </div>
      }
      onReset={() => {
        setVecA({ x: 5.5, y: 1.5 });
        setVecB({ x: 2.0, y: 4.5 });
        setMode('cross');
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            const { x, y } = getPointerPos(canvasRef.current, e);
            const { ox, oy, scale } = viewRef.current;
            const dA = Math.hypot(x - (ox + vecA.x * scale), y - (oy - vecA.y * scale));
            const dB = Math.hypot(x - (ox + vecB.x * scale), y - (oy - vecB.y * scale));
            if (dA < 28 || dA <= dB) {
              if (dA < 36) {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragTarget('a');
              }
            } else if (dB < 36) {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDragTarget('b');
            }
          }}
          onPointerMove={(e) => {
            if (dragTarget !== 'none') handlePointer(e, dragTarget);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            setDragTarget('none');
          }}
          className={`w-full h-full block touch-none ${dragTarget !== 'none' ? 'cursor-grabbing' : 'cursor-pointer'}`}
          aria-label="ভেক্টর ডট ও ক্রস গুণন সিমুলেশন"
        />
      }
      metrics={[
        { label: 'ডট গুণন (A·B)', value: `${metrics.dot.toFixed(2)}`, accentClass: 'text-amber-300' },
        { label: 'ক্রস গুণন |A×B|', value: `${Math.abs(metrics.crossZ).toFixed(2)}`, accentClass: 'text-emerald-300' },
        { label: 'কোণ (θ)', value: `${metrics.thetaDeg.toFixed(1)}°`, accentClass: 'text-purple-300' },
        { label: 'লম্ব শর্ত (90°)', value: Math.abs(metrics.dot) < 0.25 ? '✓ লম্ব' : 'লম্ব নয়', accentClass: Math.abs(metrics.dot) < 0.25 ? 'text-emerald-300' : 'text-slate-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setVecA({ x: 5, y: 0 });
                setVecB({ x: 0, y: 4 });
              }}
              className="px-2 py-2 text-xs rounded-lg border border-sky-400/50 bg-sky-500/15 text-sky-200 cursor-pointer"
            >
              লম্ব করো (90°)
            </button>
            <button
              type="button"
              onClick={() => {
                setVecA({ x: 5, y: 2 });
                setVecB({ x: 2.5, y: 1 });
              }}
              className="px-2 py-2 text-xs rounded-lg border border-emerald-400/50 bg-emerald-500/15 text-emerald-200 cursor-pointer"
            >
              সমান্তরাল (0°)
            </button>
          </div>
          <LabParamControl id="vp-ax" label="A এর x-উপাংশ" value={vecA.x} min={-3} max={8} step={0.5} accent="sky" inputMin={-20} inputMax={20} onChange={(x) => setVecA((v) => ({ ...v, x }))} />
          <LabParamControl id="vp-ay" label="A এর y-উপাংশ" value={vecA.y} min={-2} max={6} step={0.5} accent="sky" inputMin={-20} inputMax={20} onChange={(y) => setVecA((v) => ({ ...v, y }))} />
          <LabParamControl id="vp-bx" label="B এর x-উপাংশ" value={vecB.x} min={-3} max={8} step={0.5} accent="rose" inputMin={-20} inputMax={20} onChange={(x) => setVecB((v) => ({ ...v, x }))} />
          <LabParamControl id="vp-by" label="B এর y-উপাংশ" value={vecB.y} min={-2} max={6} step={0.5} accent="rose" inputMin={-20} inputMax={20} onChange={(y) => setVecB((v) => ({ ...v, y }))} />
        </>
      }
      boardTip="A·B = 0 হলে ভেক্টর দুটি পরস্পর লম্ব এবং A×B = 0 হলে পরস্পর সমান্তরাল হয়।"
    />
  );
}

/* ============================================================================
   Chapter 03 Sub-Lab C: Motion Graphs (Moving Car + Live s-t, v-t, a-t Graphs!)
   ============================================================================ */
export function MotionGraphsLab() {
  const [initVel, setInitVel] = useState(2);
  const [accel, setAccel] = useState(1.5);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<{ t: number; history: { t: number; s: number; v: number }[] }>({ t: 0, history: [{ t: 0, s: 0, v: 2 }] });
  const theme = useLabStageTheme();
  const maxT = 8;

  useEffect(() => {
    simRef.current = { t: 0, history: [{ t: 0, s: 0, v: initVel }] };
  }, [initVel, accel]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      const st = simRef.current;

      if (running) {
        st.t += dt;
        if (st.t > maxT) {
          st.t = 0;
          st.history = [{ t: 0, s: 0, v: initVel }];
        } else {
          const s = initVel * st.t + 0.5 * accel * st.t * st.t;
          const v = initVel + accel * st.t;
          st.history.push({ t: st.t, s, v });
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const roadY = 92;

          drawLabBackdrop(ctx, width, height, theme, 'sky');
          drawSoftCloud(ctx, width * 0.2, 24, 0.72, 0.8, isLight);
          drawSoftCloud(ctx, width * 0.76, 22, 0.82, 0.74, isLight);
          drawRollingHills(ctx, width, roadY - 12, isLight);

          // Asphalt track
          ctx.fillStyle = isLight ? '#475569' : '#1E293B';
          ctx.fillRect(0, roadY - 12, width, 30);
          ctx.strokeStyle = 'rgba(255,255,255,0.48)';
          ctx.setLineDash([14, 14]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, roadY + 3);
          ctx.lineTo(width, roadY + 3);
          ctx.stroke();
          ctx.setLineDash([]);

          // Distance markers
          ctx.fillStyle = isLight ? '#0F172A' : '#CBD5E1';
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          const trackLeft = 36;
          const trackW = width - 72;
          for (let m = 0; m <= 80; m += 20) {
            const mx = trackLeft + (m / 80) * trackW;
            ctx.fillRect(mx, roadY - 16, 1.5, 6);
            ctx.fillText(`${m}m`, mx - 8, roadY + 30);
          }

          // Car position clamped along track
          const sNow = initVel * st.t + 0.5 * accel * st.t * st.t;
          const vNow = initVel + accel * st.t;
          const carX = trackLeft + clamp(sNow / 80, -0.05, 1.02) * trackW;

          drawContactShadow(ctx, carX, roadY + 12, 24, 4.5, 0.36);
          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.roundRect(carX - 20, roadY - 10, 40, 18, 5);
          ctx.fill();
          ctx.fillStyle = '#BAE6FD';
          ctx.beginPath();
          ctx.roundRect(carX - 8, roadY - 18, 18, 10, 3);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(carX - 12, roadY + 8, 5, 0, Math.PI * 2);
          ctx.arc(carX + 12, roadY + 8, 5, 0, Math.PI * 2);
          ctx.fill();

          if (Math.abs(vNow) > 0.2) drawArrow(ctx, carX, roadY - 22, carX + clamp(vNow * 4, -46, 56), roadY - 22, '#10B981', 2.4, 7);

          // Dual synchronized graphs below road: s-t (left) and v-t (right) with area shaded!
          const gTop = roadY + 46;
          const gH = Math.max(96, height - gTop - 22);
          const gW = (width - 66) / 2;

          const drawPlot = (
            gx: number,
            title: string,
            color: string,
            yMin: number,
            yMax: number,
            getY: (pt: { t: number; s: number; v: number }) => number,
            shadeArea: boolean,
          ) => {
            ctx.fillStyle = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(11,16,27,0.88)';
            ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(148,163,184,0.28)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(gx, gTop, gW, gH, 8);
            ctx.fill();
            ctx.stroke();

            const px0 = gx + 30;
            const py0 = gTop + gH - 22;
            const pw = gW - 42;
            const ph = gH - 42;
            const zeroY = py0 - ((0 - yMin) / (yMax - yMin)) * ph;

            ctx.strokeStyle = isLight ? '#64748B' : '#475569';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(px0, gTop + 18);
            ctx.lineTo(px0, py0);
            ctx.moveTo(px0, clamp(zeroY, gTop + 18, py0));
            ctx.lineTo(px0 + pw, clamp(zeroY, gTop + 18, py0));
            ctx.stroke();

            if (st.history.length > 1) {
              if (shadeArea) {
                ctx.fillStyle = `${color}28`;
                ctx.beginPath();
                ctx.moveTo(px0, clamp(zeroY, gTop + 18, py0));
                st.history.forEach((pt) => {
                  const x = px0 + (pt.t / maxT) * pw;
                  const y = clamp(py0 - ((getY(pt) - yMin) / (yMax - yMin)) * ph, gTop + 18, py0);
                  ctx.lineTo(x, y);
                });
                const lastPt = st.history[st.history.length - 1];
                ctx.lineTo(px0 + (lastPt.t / maxT) * pw, clamp(zeroY, gTop + 18, py0));
                ctx.closePath();
                ctx.fill();
              }

              ctx.strokeStyle = color;
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              st.history.forEach((pt, idx) => {
                const x = px0 + (pt.t / maxT) * pw;
                const y = clamp(py0 - ((getY(pt) - yMin) / (yMax - yMin)) * ph, gTop + 18, py0);
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              });
              ctx.stroke();
            }

            ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0';
            ctx.font = '700 10px "IBM Plex Mono", monospace';
            ctx.fillText(title, gx + 10, gTop + 14);
          };

          drawPlot(22, 'সরণ বনাম সময় (s − t)', '#0284C7', -10, 85, (p) => p.s, false);
          drawPlot(44 + gW, 'বেগ বনাম সময় (v − t · ক্ষেত্রফল = সরণ)', '#10B981', -8, 26, (p) => p.v, true);

          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [initVel, accel, running, speed, theme]);

  const sEnd = initVel * maxT + 0.5 * accel * maxT * maxT;
  const vEnd = initVel + accel * maxT;

  return (
    <LabShell
      formula="s = ut + ½at² · v = u + at"
      symbolGuide="u = আদিবেগ · a = ত্বরণ · v−t লেখচিত্রের ক্ষেত্রফল = মোট সরণ"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setInitVel(2);
        setAccel(1.5);
        simRef.current = { t: 0, history: [{ t: 0, s: 0, v: 2 }] };
        setRunning(true);
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="গতি লেখচিত্র সিমুলেশন" />}
      metrics={[
        { label: 'আদিবেগ (u)', value: `${initVel.toFixed(1)} m/s`, accentClass: 'text-sky-300' },
        { label: 'ত্বরণ (a)', value: `${accel.toFixed(1)} m/s²`, accentClass: 'text-amber-300' },
        { label: '৮ সেকেন্ডে বেগ', value: `${vEnd.toFixed(1)} m/s`, accentClass: 'text-emerald-300' },
        { label: 'মোট সরণ (s)', value: `${sEnd.toFixed(1)} m`, accentClass: 'text-rose-300' },
      ]}
      controls={
        <>
          <LabParamControl id="mg-u" label="আদিবেগ (u)" value={initVel} min={-4} max={14} step={0.5} unit="m/s" accent="sky" inputMin={-20} inputMax={40} onChange={setInitVel} />
          <LabParamControl id="mg-a" label="ত্বরণ / মন্দন (a)" value={accel} min={-2.5} max={4} step={0.25} unit="m/s²" accent="rose" inputMin={-10} inputMax={15} onChange={setAccel} />
        </>
      }
      boardTip="v−t লেখচিত্রের ঢাল হলো ত্বরণ (a) এবং রেখাটির নিচের ক্ষেত্রফল হলো মোট সরণ (s)।"
    />
  );
}

/* ============================================================================
   Chapter 04 Sub-Lab B: 1D Elastic / Inelastic Collision Lab (Momentum!)
   ============================================================================ */
export function CollisionLab() {
  const [m1, setM1] = useState(4);
  const [m2, setM2] = useState(2);
  const [u1, setU1] = useState(6);
  const [u2, setU2] = useState(-3);
  const [restitution, setRestitution] = useState(1.0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef({ x1: 0.22, x2: 0.78, v1: 6, v2: -3, flash: 0, collided: false });
  const theme = useLabStageTheme();

  const calc = useMemo(() => {
    const pTotal = m1 * u1 + m2 * u2;
    const keInit = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
    const v1Final = (m1 * u1 + m2 * u2 - m2 * restitution * (u1 - u2)) / (m1 + m2);
    const v2Final = (m1 * u1 + m2 * u2 + m1 * restitution * (u1 - u2)) / (m1 + m2);
    const keFinal = 0.5 * m1 * v1Final * v1Final + 0.5 * m2 * v2Final * v2Final;
    return { pTotal, keInit, v1Final, v2Final, keFinal };
  }, [m1, m2, u1, u2, restitution]);

  const resetCarts = () => {
    simRef.current = { x1: 0.22, x2: 0.78, v1: u1, v2: u2, flash: 0, collided: false };
    setRunning(true);
  };

  useEffect(() => {
    simRef.current = { x1: 0.22, x2: 0.78, v1: u1, v2: u2, flash: 0, collided: false };
  }, [m1, m2, u1, u2, restitution]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      const st = simRef.current;

      if (running) {
        st.x1 += st.v1 * 0.055 * dt;
        st.x2 += st.v2 * 0.055 * dt;
        if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 3);

        const minGap = 0.095;
        if (st.x2 - st.x1 <= minGap && st.v1 > st.v2) {
          const mid = (st.x1 + st.x2) / 2;
          st.x1 = mid - minGap / 2;
          st.x2 = mid + minGap / 2;
          const nv1 = (m1 * st.v1 + m2 * st.v2 - m2 * restitution * (st.v1 - st.v2)) / (m1 + m2);
          const nv2 = (m1 * st.v1 + m2 * st.v2 + m1 * restitution * (st.v1 - st.v2)) / (m1 + m2);
          st.v1 = nv1;
          st.v2 = nv2;
          st.flash = 1;
          st.collided = true;
          playSoftSound(220, 0.08, 'triangle', 0.08);
        }
        if (st.x1 < 0.07) {
          st.x1 = 0.07;
          st.v1 = Math.abs(st.v1);
        }
        if (st.x2 > 0.93) {
          st.x2 = 0.93;
          st.v2 = -Math.abs(st.v2);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const trackY = height * 0.62;

          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          // Metallic air-track rail
          const railG = ctx.createLinearGradient(0, trackY, 0, trackY + 18);
          railG.addColorStop(0, isLight ? '#CBD5E1' : '#64748B');
          railG.addColorStop(1, isLight ? '#64748B' : '#1E293B');
          ctx.fillStyle = railG;
          ctx.fillRect(18, trackY, width - 36, 16);
          // End bumpers
          ctx.fillStyle = '#E11D48';
          ctx.fillRect(12, trackY - 36, 10, 52);
          ctx.fillRect(width - 22, trackY - 36, 10, 52);

          const drawCart = (cx: number, mass: number, vel: number, c1: string, c2: string, label: string) => {
            const cw = 38 + mass * 3.5;
            const ch = 28 + mass * 1.6;
            drawContactShadow(ctx, cx, trackY + 2, cw * 0.56, 5, 0.28);
            const g = ctx.createLinearGradient(cx - cw / 2, trackY - ch, cx + cw / 2, trackY);
            g.addColorStop(0, c1);
            g.addColorStop(1, c2);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.roundRect(cx - cw / 2, trackY - ch - 6, cw, ch, 6);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.6)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            // Wheels
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(cx - cw / 3, trackY - 3, 5.5, 0, Math.PI * 2);
            ctx.arc(cx + cw / 3, trackY - 3, 5.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '700 11px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${label}: ${mass}kg`, cx, trackY - ch / 2 - 2);
            ctx.textAlign = 'left';

            if (Math.abs(vel) > 0.15) {
              drawArrow(ctx, cx, trackY - ch - 18, cx + clamp(vel * 8, -76, 76), trackY - ch - 18, c2, 2.8, 8);
              drawBadge(ctx, cx, trackY - ch - 34, `${vel.toFixed(1)} m/s`, c2, width, height, isLight);
            }
          };

          const c1x = st.x1 * width;
          const c2x = st.x2 * width;
          drawCart(c1x, m1, st.v1, '#38BDF8', '#0369A1', 'm₁');
          drawCart(c2x, m2, st.v2, '#FB7185', '#BE123C', 'm₂');

          if (st.flash > 0) {
            const fx = (c1x + c2x) / 2;
            ctx.fillStyle = `rgba(251,191,36,${st.flash * 0.78})`;
            ctx.beginPath();
            ctx.arc(fx, trackY - 24, 18 + (1 - st.flash) * 28, 0, Math.PI * 2);
            ctx.fill();
          }

          // Live KE vs initial KE bar HUD
          const curKe = 0.5 * m1 * st.v1 * st.v1 + 0.5 * m2 * st.v2 * st.v2;
          const keRef = Math.max(1, calc.keInit);
          drawEnergyBars(
            ctx,
            width - 134,
            16,
            116,
            112,
            [
              { label: 'Ek₀', fraction: 1, color: '#0284C7' },
              { label: 'Ek', fraction: clamp(curKe / keRef, 0, 1), color: '#10B981' },
            ],
            isLight,
            'গতিশক্তি',
          );

          drawBadge(ctx, 118, 26, `মোট ভরবেগ P = ${calc.pTotal.toFixed(1)} kg·m/s`, '#7C3AED', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [m1, m2, u1, u2, restitution, running, speed, calc, theme]);

  return (
    <LabShell
      formula="m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂"
      symbolGuide="e = 1 (স্থিতিস্থাপক) · e = 0 (পূর্ণ অস্থিতিস্থাপক)"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <button type="button" onClick={resetCarts} className="px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-rose-500 text-white cursor-pointer">
          পুনরায় সংঘর্ষ
        </button>
      }
      onReset={resetCarts}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="ভরবেগের সংরক্ষণ ও সংঘর্ষ ল্যাব" />}
      metrics={[
        { label: 'মোট ভরবেগ (P)', value: `${calc.pTotal.toFixed(1)} kg·m/s`, accentClass: 'text-purple-300' },
        { label: 'শেষ বেগ (v₁)', value: `${calc.v1Final.toFixed(2)} m/s`, accentClass: 'text-sky-300' },
        { label: 'শেষ বেগ (v₂)', value: `${calc.v2Final.toFixed(2)} m/s`, accentClass: 'text-rose-300' },
        { label: 'গতিশক্তি হ্রাস', value: `${Math.max(0, calc.keInit - calc.keFinal).toFixed(1)} J`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => setRestitution(1)} className={`py-1.5 text-xs rounded border cursor-pointer ${restitution === 1 ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold' : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'}`}>
              স্থিতিস্থাপক (e=1)
            </button>
            <button type="button" onClick={() => setRestitution(0)} className={`py-1.5 text-xs rounded border cursor-pointer ${restitution === 0 ? 'bg-rose-500/20 border-rose-400 text-rose-200 font-semibold' : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'}`}>
              অস্থিতিস্থাপক (e=0)
            </button>
          </div>
          <LabParamControl id="cl-m1" label="ভর m₁" value={m1} min={1} max={10} step={0.5} unit="kg" accent="sky" inputMin={0.5} inputMax={50} onChange={setM1} />
          <LabParamControl id="cl-m2" label="ভর m₂" value={m2} min={1} max={10} step={0.5} unit="kg" accent="rose" inputMin={0.5} inputMax={50} onChange={setM2} />
          <LabParamControl id="cl-u1" label="আদিবেগ u₁" value={u1} min={-8} max={12} step={0.5} unit="m/s" accent="sky" inputMin={-30} inputMax={30} onChange={setU1} />
          <LabParamControl id="cl-u2" label="আদিবেগ u₂" value={u2} min={-12} max={8} step={0.5} unit="m/s" accent="rose" inputMin={-30} inputMax={30} onChange={setU2} />
        </>
      }
      boardTip="সব সংঘর্ষে ভরবেগ সংরক্ষিত থাকে, কিন্তু গতিশক্তি কেবল স্থিতিস্থাপক সংঘর্ষে (e=1) সংরক্ষিত থাকে।"
    />
  );
}

/* ============================================================================
   Chapter 04 Sub-Lab C: Torque & Seesaw Balance Lab (Draggable Masses!)
   ============================================================================ */
export function TorqueBalanceLab() {
  const [mLeft, setMLeft] = useState(6);
  const [dLeft, setDLeft] = useState(3);
  const [mRight, setMRight] = useState(4);
  const [dRight, setDRight] = useState(4.5);
  const [dragging, setDragging] = useState<'none' | 'left' | 'right'>('none');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geomRef = useRef({ cx: 240, cy: 200, pxPerM: 32 });
  const theme = useLabStageTheme();

  const tauLeft = mLeft * 9.8 * dLeft;
  const tauRight = mRight * 9.8 * dRight;
  const netTau = tauRight - tauLeft;
  const tiltRad = clamp(netTau / 220, -0.32, 0.32);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 30, isLight);

    const cx = width / 2;
    const baseY = height - 48;
    const pivotY = baseY - 62;
    const pxPerM = Math.min(38, (width - 80) / 11);
    geomRef.current = { cx, cy: pivotY, pxPerM };

    // Ground & fulcrum pedestal
    drawContactShadow(ctx, cx, baseY + 4, 86, 8, 0.25);
    ctx.fillStyle = isLight ? '#475569' : '#334155';
    ctx.fillRect(0, baseY, width, height - baseY);

    const fulGrad = ctx.createLinearGradient(cx - 28, pivotY, cx + 28, baseY);
    fulGrad.addColorStop(0, '#D97706');
    fulGrad.addColorStop(0.5, '#FDE68A');
    fulGrad.addColorStop(1, '#78350F');
    ctx.fillStyle = fulGrad;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(cx - 32, baseY);
    ctx.lineTo(cx + 32, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tilted wooden beam
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(tiltRad);
    const beamLen = pxPerM * 10.6;
    const bGrad = ctx.createLinearGradient(0, -10, 0, 10);
    bGrad.addColorStop(0, '#F59E0B');
    bGrad.addColorStop(0.5, '#B45309');
    bGrad.addColorStop(1, '#78350F');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(-beamLen / 2, -9, beamLen, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Meter ticks
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let m = -5; m <= 5; m++) {
      const tx = m * pxPerM;
      ctx.beginPath();
      ctx.moveTo(tx, -9);
      ctx.lineTo(tx, -1);
      ctx.stroke();
      if (m !== 0) ctx.fillText(`${Math.abs(m)}`, tx, 7);
    }

    // Left mass block
    const drawBlock = (bx: number, mass: number, color: string, active: boolean) => {
      const s = 26 + mass * 1.8;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(bx - s / 2, -9 - s, s, s, 5);
      ctx.fill();
      ctx.strokeStyle = active ? '#FDE047' : '#FFFFFF';
      ctx.lineWidth = active ? 2.6 : 1.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.fillText(`${mass}kg`, bx, -9 - s / 2 + 4);
    };
    drawBlock(-dLeft * pxPerM, mLeft, '#0284C7', dragging === 'left');
    drawBlock(dRight * pxPerM, mRight, '#E11D48', dragging === 'right');
    ctx.textAlign = 'left';
    ctx.restore();

    drawBolt(ctx, cx, pivotY, 5);
    drawBadge(
      ctx,
      cx,
      28,
      Math.abs(netTau) < 3 ? '✓ সাম্যাবস্থা! (τ_বাম = τ_ডান)' : netTau > 0 ? 'ডানদিকে ঘুরছে (ঘড়ির কাঁটার দিকে)' : 'বামদিকে ঘুরছে (বিপরীতে)',
      Math.abs(netTau) < 3 ? '#10B981' : '#F59E0B',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [mLeft, dLeft, mRight, dRight, netTau, tiltRad, dragging, theme]);

  return (
    <LabShell
      formula="τ = r · F = r · mg (সাম্য: τ_বাম = τ_ডান)"
      symbolGuide="r = অক্ষ থেকে দূরত্ব · τ = টর্ক (N·m)"
      dragHint="নীল বা লাল ভরটা টেনে ডানে-বামে সরিয়ে ব্যালেন্স করো"
      onReset={() => {
        setMLeft(6);
        setDLeft(3);
        setMRight(4);
        setDRight(4.5);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            const { x } = getPointerPos(canvasRef.current, e);
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(x < geomRef.current.cx ? 'left' : 'right');
          }}
          onPointerMove={(e) => {
            if (dragging === 'none' || !canvasRef.current) return;
            const { x } = getPointerPos(canvasRef.current, e);
            const dist = clamp(Math.round((Math.abs(x - geomRef.current.cx) / geomRef.current.pxPerM) * 2) / 2, 0.5, 5);
            if (dragging === 'left') setDLeft(dist);
            else setDRight(dist);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging('none');
          }}
          className={`w-full h-full block touch-none ${dragging !== 'none' ? 'cursor-grabbing' : 'cursor-ew-resize'}`}
          aria-label="টর্ক ও সাম্যাবস্থা ল্যাব"
        />
      }
      metrics={[
        { label: 'বাম টর্ক (τ₁)', value: `${tauLeft.toFixed(1)} N·m`, accentClass: 'text-sky-300' },
        { label: 'ডান টর্ক (τ₂)', value: `${tauRight.toFixed(1)} N·m`, accentClass: 'text-rose-300' },
        { label: 'লব্ধি টর্ক', value: `${netTau.toFixed(1)} N·m`, accentClass: 'text-amber-300' },
        { label: 'অবস্থা', value: Math.abs(netTau) < 3 ? 'সাম্যাবস্থা' : 'ঘূর্ণনশীল', accentClass: Math.abs(netTau) < 3 ? 'text-emerald-300' : 'text-rose-300' },
      ]}
      controls={
        <>
          <LabParamControl id="tq-ml" label="বাম ভর (m₁)" value={mLeft} min={1} max={12} step={0.5} unit="kg" accent="sky" inputMin={0.5} inputMax={50} onChange={setMLeft} />
          <LabParamControl id="tq-dl" label="বাম দূরত্ব (r₁)" value={dLeft} min={0.5} max={5} step={0.5} unit="m" accent="sky" inputMin={0.5} inputMax={10} onChange={setDLeft} />
          <LabParamControl id="tq-mr" label="ডান ভর (m₂)" value={mRight} min={1} max={12} step={0.5} unit="kg" accent="rose" inputMin={0.5} inputMax={50} onChange={setMRight} />
          <LabParamControl id="tq-dr" label="ডান দূরত্ব (r₂)" value={dRight} min={0.5} max={5} step={0.5} unit="m" accent="rose" inputMin={0.5} inputMax={10} onChange={setDRight} />
        </>
      }
      boardTip="ঘূর্ণন সাম্যের জন্য বামদিকের টর্ক ও ডানদিকের টর্কের মান সমান হতে হয় (m₁r₁ = m₂r₂)।"
    />
  );
}

/* ============================================================================
   Chapter 05 Sub-Lab B: Spring-Mass Hooke's Law & Energy Conservation
   ============================================================================ */
export function SpringMassLab() {
  const [springK, setSpringK] = useState(40);
  const [massKg, setMassKg] = useState(2.5);
  const [damping, setDamping] = useState(0.08);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const odeRef = useRef({ y: 0.45, v: 0 });
  const geomRef = useRef({ topY: 42, restPx: 120, pxPerM: 120 });
  const theme = useLabStageTheme();

  const eqExtM = (massKg * 9.8) / springK;
  const periodS = 2 * Math.PI * Math.sqrt(massKg / springK);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      const st = odeRef.current;

      if (running && !dragging) {
        const sub = 6;
        const h = dt / sub;
        for (let i = 0; i < sub; i++) {
          const acc = 9.8 - (springK / massKg) * st.y - damping * st.v;
          st.v += acc * h;
          st.y = clamp(st.y + st.v * h, -0.3, 1.45);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 28, isLight);

          const xMid = width * 0.36;
          const topY = 38;
          const restPx = 92;
          const pxPerM = Math.min(130, (height - 175) / 1.15);
          geomRef.current = { topY, restPx, pxPerM };
          const massY = topY + restPx + st.y * pxPerM;
          const eqY = topY + restPx + eqExtM * pxPerM;

          // Overhead steel bar with bolts
          ctx.fillStyle = isLight ? '#334155' : '#475569';
          ctx.fillRect(xMid - 62, topY - 16, 124, 16);
          drawBolt(ctx, xMid - 48, topY - 8, 3);
          drawBolt(ctx, xMid + 48, topY - 8, 3);

          // Equilibrium reference dashed line
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(xMid - 72, eqY);
          ctx.lineTo(xMid + 72, eqY);
          ctx.stroke();
          ctx.setLineDash([]);
          drawBadge(ctx, xMid - 96, eqY, 'সাম্যবস্থা', '#10B981', width, height, isLight);

          // Coiled metallic spring
          const coils = 12;
          const springH = Math.max(26, massY - topY);
          ctx.strokeStyle = isLight ? '#475569' : '#CBD5E1';
          ctx.lineWidth = 3.2;
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(xMid, topY);
          for (let i = 1; i <= coils; i++) {
            const cy = topY + (i / coils) * springH;
            const cx = xMid + (i === coils ? 0 : i % 2 === 0 ? -18 : 18);
            ctx.lineTo(cx, cy);
          }
          ctx.stroke();

          // Brass hanging block
          const bw = 42 + massKg * 4;
          const bh = 36 + massKg * 2.5;
          drawContactShadow(ctx, xMid, height - 18, bw * 0.56, 6, 0.22);
          const mGrad = ctx.createLinearGradient(xMid - bw / 2, massY, xMid + bw / 2, massY + bh);
          mGrad.addColorStop(0, '#FDE68A');
          mGrad.addColorStop(0.5, '#D97706');
          mGrad.addColorStop(1, '#78350F');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.roundRect(xMid - bw / 2, massY, bw, bh, 6);
          ctx.fill();
          ctx.strokeStyle = dragging ? '#38BDF8' : '#451A03';
          ctx.lineWidth = dragging ? 2.6 : 1.6;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${massKg} kg`, xMid, massY + bh / 2 + 4);
          ctx.textAlign = 'left';

          // Live energy bars (Ek, Es elastic, Total)
          const ek = 0.5 * massKg * st.v * st.v;
          const es = 0.5 * springK * st.y * st.y;
          const maxE = Math.max(10, 0.5 * springK * Math.pow(eqExtM + 0.45, 2));
          drawEnergyBars(
            ctx,
            width - 152,
            42,
            132,
            height - 96,
            [
              { label: 'Ek', fraction: ek / maxE, color: '#10B981' },
              { label: 'Es', fraction: es / maxE, color: '#0284C7' },
              { label: 'মোট', fraction: (ek + es) / maxE, color: '#7C3AED' },
            ],
            isLight,
            'স্প্রিং শক্তি (J)',
          );
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [springK, massKg, damping, running, speed, dragging, eqExtM, theme]);

  return (
    <LabShell
      formula="F = −kx · E_s = ½kx² · T = 2π√(m/k)"
      symbolGuide="k = স্প্রিং ধ্রুবক · x = প্রসারণ · E_s = সঞ্চিত বিভব শক্তি"
      dragHint="পিতলের ভরটা হাত দিয়ে নিচে টেনে ছেড়ে দাও"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setSpringK(40);
        setMassKg(2.5);
        setDamping(0.08);
        odeRef.current = { y: 0.45, v: 0 };
        setRunning(true);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!dragging || !canvasRef.current) return;
            const { y } = getPointerPos(canvasRef.current, e);
            odeRef.current.y = clamp((y - geomRef.current.topY - geomRef.current.restPx) / geomRef.current.pxPerM, -0.25, 1.35);
            odeRef.current.v = 0;
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="স্প্রিং ও হুকের সূত্র ল্যাব"
        />
      }
      metrics={[
        { label: 'সাম্য প্রসারণ (x)', value: `${(eqExtM * 100).toFixed(1)} cm`, accentClass: 'text-emerald-300' },
        { label: 'দোলনকাল (T)', value: `${periodS.toFixed(2)} s`, accentClass: 'text-sky-300' },
        { label: 'স্প্রিং ধ্রুবক (k)', value: `${springK} N/m`, accentClass: 'text-amber-300' },
        { label: 'সঞ্চিত শক্তি', value: `${(0.5 * springK * eqExtM * eqExtM).toFixed(2)} J`, accentClass: 'text-purple-300' },
      ]}
      controls={
        <>
          <LabParamControl id="sp-k" label="স্প্রিং ধ্রুবক (k)" value={springK} min={15} max={100} step={5} unit="N/m" accent="sky" inputMin={5} inputMax={500} onChange={setSpringK} />
          <LabParamControl id="sp-m" label="ঝুলানো ভর (m)" value={massKg} min={0.5} max={6} step={0.5} unit="kg" inputMin={0.1} inputMax={50} onChange={setMassKg} />
          <LabParamControl id="sp-d" label="বায়ু ঘর্ষণ" value={damping} min={0} max={0.6} step={0.02} accent="rose" inputMin={0} inputMax={2} onChange={setDamping} />
        </>
      }
      boardTip="স্প্রিং ধ্রুবক k বাড়লে স্প্রিং শক্ত হয়, প্রসারণ কমে এবং দোলনকালও কমে যায়।"
    />
  );
}

/* ============================================================================
   Chapter 06 Sub-Lab B: Gravity Profile Inside & Outside Earth (g vs r)
   ============================================================================ */
export function GravityDepthLab() {
  const [distRatio, setDistRatio] = useState(1.0); // r / R (0.1 to 2.5)
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef({ cx: 140, cy: 190, Rpx: 90 });
  const theme = useLabStageTheme();

  const Rkm = 6400;
  const g0 = 9.8;
  const gNow = distRatio <= 1 ? g0 * distRatio : g0 / (distRatio * distRatio);
  const altKm = (distRatio - 1) * Rkm;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 30, isLight);

    const cx = width * 0.28;
    const cy = height * 0.52;
    const Rpx = Math.min(82, height * 0.26);
    viewRef.current = { cx, cy, Rpx };

    // Cutaway Earth layers (crust, mantle, core)
    const drawLayer = (frac: number, c1: string, c2: string) => {
      const g = ctx.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, Rpx * frac);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, Rpx * frac, 0, Math.PI * 2);
      ctx.fill();
    };
    drawLayer(1.0, '#38BDF8', '#0284C7');
    drawLayer(0.92, '#B45309', '#78350F');
    drawLayer(0.55, '#EA580C', '#9A3412');
    drawLayer(0.28, '#FEF08A', '#F59E0B');

    // Vertical mine-to-space probe track
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.3)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - Rpx * 2.1);
    ctx.stroke();
    ctx.setLineDash([]);

    const probeY = cy - clamp(distRatio, 0.05, 2.0) * Rpx;
    drawDragHandle(ctx, cx, probeY, '#E11D48', dragging, 8);
    drawArrow(ctx, cx, probeY, cx, probeY + clamp(gNow * 4.5, 4, 44), '#E11D48', 2.4, 7);

    // Live g vs r Graph on right
    const gx = width * 0.5;
    const gy = 48;
    const gw = width * 0.45;
    const gh = height - 96;
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(11,16,27,0.88)';
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.2)' : 'rgba(148,163,184,0.28)';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 8);
    ctx.fill();
    ctx.stroke();

    const ax = gx + 34;
    const ay = gy + gh - 26;
    const pw = gw - 50;
    const ph = gh - 48;

    ctx.strokeStyle = isLight ? '#334155' : '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ax, gy + 18);
    ctx.lineTo(ax, ay);
    ctx.lineTo(ax + pw, ay);
    ctx.stroke();

    // Exact piecewise g(r) curve
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const rr = (i / 100) * 2.5;
      const gg = rr <= 1 ? rr : 1 / (rr * rr);
      const px = ax + (rr / 2.5) * pw;
      const py = ay - gg * ph * 0.9;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const mx = ax + (distRatio / 2.5) * pw;
    const my = ay - (gNow / g0) * ph * 0.9;
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(mx, my, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    ctx.fillText('g বনাম দূরত্ব (r/R) লেখচিত্র', gx + 12, gy + 15);
    ctx.fillText('R (ভূপৃষ্ঠ)', ax + (1 / 2.5) * pw - 20, ay + 16);
    ctx.restore();
  }, [distRatio, gNow, dragging, theme]);

  return (
    <LabShell
      formula="ভেতরে: g′=g(1−h/R) · বাইরে: g′=gR²/(R+h)²"
      symbolGuide="R = 6400 km · পৃথিবীর কেন্দ্রে g = 0, ভূপৃষ্ঠে সর্বোচ্চ (9.8)"
      dragHint="লাল বিন্দুটা টেনে পৃথিবীর কেন্দ্র থেকে মহাকাশে ওঠানামা করো"
      onReset={() => setDistRatio(1.0)}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!dragging || !canvasRef.current) return;
            const { y } = getPointerPos(canvasRef.current, e);
            const next = clamp((viewRef.current.cy - y) / viewRef.current.Rpx, 0.0, 2.5);
            setDistRatio(Math.round(next * 20) / 20);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="অভিকর্ষজ ত্বরণের পরিবর্তন সিমুলেশন"
        />
      }
      metrics={[
        { label: 'অভিকর্ষ (g′)', value: `${gNow.toFixed(2)} m/s²`, accentClass: 'text-rose-300' },
        { label: 'অবস্থান (r/R)', value: `${distRatio.toFixed(2)} R`, accentClass: 'text-sky-300' },
        { label: altKm >= 0 ? 'উচ্চতা (h)' : 'গভীরতা (d)', value: `${Math.abs(altKm).toFixed(0)} km`, accentClass: 'text-amber-300' },
        { label: 'ওজন (10 kg)', value: `${(10 * gNow).toFixed(1)} N`, accentClass: 'text-emerald-300' },
      ]}
      controls={
        <LabParamControl id="gd-r" label="কেন্দ্র থেকে দূরত্ব (r/R)" value={distRatio} min={0} max={2.5} step={0.05} unit="R" accent="sky" inputMin={0} inputMax={10} onChange={setDistRatio} />
      }
      boardTip="ভূপৃষ্ঠে g সর্বোচ্চ; কেন্দ্রে নামলেও কমে (সরলরৈখিক) এবং উপরে উঠলেও কমে (বর্গীয়ভাবে)।"
    />
  );
}

/* ============================================================================
   Chapter 07 Sub-Lab C: Viscosity & Stokes' Law Terminal Velocity
   ============================================================================ */
export function ViscosityLab() {
  const [liquid, setLiquid] = useState<'honey' | 'glycerin' | 'oil' | 'water'>('glycerin');
  const [ballRadiusMm, setBallRadiusMm] = useState(4);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ballRef = useRef({ y: 0.08, v: 0 });
  const theme = useLabStageTheme();

  const specs = {
    honey: { label: 'মধু', eta: 6.0, rho: 1420, c1: '#FBBF24', c2: '#B45309' },
    glycerin: { label: 'গ্লিসারিন', eta: 1.5, rho: 1260, c1: '#BAE6FD', c2: '#0284C7' },
    oil: { label: 'তেল', eta: 0.35, rho: 900, c1: '#FEF08A', c2: '#CA8A04' },
    water: { label: 'পানি', eta: 0.02, rho: 1000, c1: '#7DD3FC', c2: '#0369A1' },
  }[liquid];

  const rhoSteel = 7800;
  const rM = ballRadiusMm * 1e-3;
  const vTerminal = (2 * rM * rM * (rhoSteel - specs.rho) * 9.8) / (9 * specs.eta);

  useEffect(() => {
    ballRef.current = { y: 0.08, v: 0 };
  }, [liquid, ballRadiusMm]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      const b = ballRef.current;

      if (running) {
        const effG = 9.8 * (1 - specs.rho / rhoSteel);
        const dragFactor = (9 * specs.eta) / (2 * rM * rM * rhoSteel);
        const acc = effG - dragFactor * b.v;
        b.v += acc * dt * 0.4;
        b.y += clamp(b.v * 0.25, 0.05, 0.85) * dt;
        if (b.y > 0.94) {
          b.y = 0.08;
          b.v = 0;
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 28, isLight);

          const cylW = Math.min(130, width * 0.28);
          const cylX = width * 0.26;
          const cylTop = 34;
          const cylH = height - 66;

          // Liquid inside glass cylinder
          const lGrad = ctx.createLinearGradient(cylX, cylTop, cylX, cylTop + cylH);
          lGrad.addColorStop(0, specs.c1);
          lGrad.addColorStop(1, specs.c2);
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = lGrad;
          ctx.fillRect(cylX + 3, cylTop + 18, cylW - 6, cylH - 20);
          ctx.globalAlpha = 1;

          // Steel ball bearing
          const bx = cylX + cylW / 2;
          const by = cylTop + 26 + b.y * (cylH - 44);
          const br = clamp(ballRadiusMm * 2.5, 6, 16);
          const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
          bg.addColorStop(0, '#F8FAFC');
          bg.addColorStop(0.5, '#64748B');
          bg.addColorStop(1, '#0F172A');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();

          // Force vectors on falling sphere
          drawArrow(ctx, bx, by, bx, by + 34, '#E11D48', 2.4, 7); // W
          drawArrow(ctx, bx - 6, by, bx - 6, by - 16, '#0284C7', 2, 6); // U buoyancy
          drawArrow(ctx, bx + 6, by, bx + 6, by - clamp((b.v / Math.max(0.01, vTerminal)) * 22, 2, 24), '#10B981', 2, 6); // Fv

          drawGlassSheen(ctx, cylX + 2, cylTop, cylW - 4, cylH);
          ctx.strokeStyle = isLight ? '#334155' : '#CBD5E1';
          ctx.lineWidth = 3;
          ctx.strokeRect(cylX, cylTop, cylW, cylH);

          drawBadge(ctx, width * 0.68, height * 0.36, `প্রান্তিক বেগ v_t = ${vTerminal.toFixed(3)} m/s`, '#0284C7', width, height, isLight);
          drawBadge(ctx, width * 0.68, height * 0.5, `সান্দ্রতাঙ্ক η = ${specs.eta} Pa·s`, '#D97706', width, height, isLight);
          drawBadge(ctx, width * 0.68, height * 0.64, 'লাল = ওজন · সবুজ = সান্দ্র বল · নীল = প্লবতা', '#10B981', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [liquid, ballRadiusMm, running, speed, specs, rM, vTerminal, theme]);

  return (
    <LabShell
      formula="F = 6πηrv · v_t = 2r²(ρ−σ)g / 9η"
      symbolGuide="η = সান্দ্রতাঙ্ক · v_t = প্রান্তিক বেগ · r = গোলকের ব্যাসার্ধ"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setLiquid('glycerin');
        setBallRadiusMm(4);
        ballRef.current = { y: 0.08, v: 0 };
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="সান্দ্রতা ও স্টোকসের সূত্র ল্যাব" />}
      metrics={[
        { label: 'প্রান্তিক বেগ (v_t)', value: `${vTerminal.toFixed(3)} m/s`, accentClass: 'text-sky-300' },
        { label: 'সান্দ্রতাঙ্ক (η)', value: `${specs.eta} Pa·s`, accentClass: 'text-amber-300' },
        { label: 'তরলের ঘনত্ব (σ)', value: `${specs.rho} kg/m³`, accentClass: 'text-emerald-300' },
        { label: 'ব্যাসার্ধ (r)', value: `${ballRadiusMm} mm`, accentClass: 'text-rose-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {(['honey', 'glycerin', 'oil', 'water'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setLiquid(k)}
                className={`py-2 text-xs rounded-lg border cursor-pointer ${
                  liquid === k ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold' : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                }`}
              >
                {k === 'honey' ? 'মধু' : k === 'glycerin' ? 'গ্লিসারিন' : k === 'oil' ? 'তেল' : 'পানি'}
              </button>
            ))}
          </div>
          <LabParamControl id="vs-r" label="গোলকের ব্যাসার্ধ (r)" value={ballRadiusMm} min={1.5} max={7} step={0.5} unit="mm" accent="rose" inputMin={0.5} inputMax={20} onChange={setBallRadiusMm} />
        </>
      }
      boardTip="প্রান্তিক বেগে পৌঁছলে নিচের ওজন (W) এবং উপরের প্লবতা ও সান্দ্র বল (U + F_v) সমান হয়।"
    />
  );
}

/* ============================================================================
   Chapter 08 Sub-Lab B: SHM Phasor Circle & Sine Wave Projection
   ============================================================================ */
export function ShmPhasorLab() {
  const [amp, setAmp] = useState(55);
  const [omega, setOmega] = useState(2.2);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);
  const theme = useLabStageTheme();

  const period = (2 * Math.PI) / omega;

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;
      if (running) phaseRef.current += omega * dt;

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 28, isLight);

          const cx = Math.max(94, width * 0.22);
          const cy = height * 0.52;
          const r = clamp(amp, 24, Math.min(height * 0.34, 86));
          const th = phaseRef.current;
          const px = cx + Math.cos(th) * r;
          const py = cy - Math.sin(th) * r;

          // Reference phasor circle
          ctx.strokeStyle = isLight ? 'rgba(2,132,199,0.45)' : 'rgba(56,189,248,0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();

          drawArrow(ctx, cx, cy, px, py, '#0284C7', 2.8, 8);
          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.arc(px, py, 7, 0, Math.PI * 2);
          ctx.fill();

          // Horizontal projection line to live sine wave
          const waveStart = cx + r + 34;
          const waveW = Math.max(80, width - waveStart - 24);
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(waveStart, py);
          ctx.stroke();
          ctx.setLineDash([]);

          // Wave baseline
          ctx.strokeStyle = isLight ? '#94A3B8' : '#334155';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(waveStart, cy);
          ctx.lineTo(waveStart + waveW, cy);
          ctx.stroke();

          // Live oscillating sine curve
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let i = 0; i <= 160; i++) {
            const u = i / 160;
            const wx = waveStart + u * waveW;
            const wy = cy - Math.sin(th - u * Math.PI * 4) * r;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();

          // Oscillating particle dot at waveStart
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(waveStart, py, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.stroke();

          drawBadge(ctx, cx, 26, `দশা φ = ${((th * 180) / Math.PI % 360).toFixed(0)}°`, '#0284C7', width, height, isLight);
          drawBadge(ctx, waveStart + waveW / 2, 26, `y = A sin(ωt) = ${(Math.sin(th) * amp).toFixed(1)}`, '#E11D48', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [amp, omega, running, speed, theme]);

  return (
    <LabShell
      formula="x = A sin(ωt) · v = ω√(A²−x²) · a = −ω²x"
      symbolGuide="A = বিস্তার · ω = কৌণিক কম্পাঙ্ক · T = 2π/ω"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setAmp(55);
        setOmega(2.2);
        phaseRef.current = 0;
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="সরল ছন্দিত স্পন্দন ও ফেজর ল্যাব" />}
      metrics={[
        { label: 'বিস্তার (A)', value: `${amp}`, accentClass: 'text-rose-300' },
        { label: 'কৌণিক বেগ (ω)', value: `${omega.toFixed(1)} rad/s`, accentClass: 'text-sky-300' },
        { label: 'পর্যায়কাল (T)', value: `${period.toFixed(2)} s`, accentClass: 'text-emerald-300' },
        { label: 'কম্পাঙ্ক (f)', value: `${(1 / period).toFixed(2)} Hz`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <LabParamControl id="sh-a" label="বিস্তার (A)" value={amp} min={25} max={85} step={2} accent="rose" inputMin={10} inputMax={150} onChange={setAmp} />
          <LabParamControl id="sh-w" label="কৌণিক কম্পাঙ্ক (ω)" value={omega} min={0.6} max={6} step={0.2} unit="rad/s" accent="sky" inputMin={0.2} inputMax={15} onChange={setOmega} />
        </>
      }
      boardTip="বৃত্তাকার পথে ঘূর্ণায়মান কণার ব্যাস বরাবর অভিক্ষেপই হলো সরল ছন্দিত স্পন্দন (SHM)।"
    />
  );
}

/* ============================================================================
   Chapter 09 Sub-Lab C: Standing Waves & Organ Pipe (String / Open / Closed)
   ============================================================================ */
export function StandingWaveLab() {
  const [pipeMode, setPipeMode] = useState<'string' | 'open' | 'closed'>('string');
  const [harmonic, setHarmonic] = useState(2);
  const [lengthM, setLengthM] = useState(1.2);
  const [soundOn, setSoundOn] = useState(false);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<{ ctx: AudioContext; osc: OscillatorNode } | null>(null);
  const theme = useLabStageTheme();

  const waveSpeed = pipeMode === 'string' ? 120 : 340;
  const effN = pipeMode === 'closed' ? harmonic * 2 - 1 : harmonic;
  const freqHz = pipeMode === 'closed' ? (effN * waveSpeed) / (4 * lengthM) : (harmonic * waveSpeed) / (2 * lengthM);
  const lambdaM = waveSpeed / freqHz;

  useEffect(() => {
    if (!soundOn) {
      if (audioRef.current) {
        void audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      g.gain.value = 0.06;
      osc.type = 'sine';
      osc.frequency.value = clamp(freqHz, 120, 1200);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start();
      audioRef.current = { ctx, osc };
    } catch {
      setSoundOn(false);
    }
    return () => {
      if (audioRef.current) {
        void audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, [soundOn, freqHz]);

  useEffect(() => {
    let animId = 0;
    let phase = 0;

    const render = () => {
      if (running) phase += 0.08 * speed;
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          const leftX = 48;
          const rightX = width - 48;
          const spanW = rightX - leftX;
          const midY = height * 0.54;
          const amp = Math.min(72, height * 0.24);

          // Organ pipe or string bridge supports
          if (pipeMode !== 'string') {
            ctx.fillStyle = isLight ? 'rgba(253,230,138,0.28)' : 'rgba(245,158,11,0.16)';
            ctx.fillRect(leftX, midY - amp - 12, spanW, (amp + 12) * 2);
            ctx.strokeStyle = '#B45309';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(leftX, midY - amp - 12);
            ctx.lineTo(rightX, midY - amp - 12);
            ctx.moveTo(leftX, midY + amp + 12);
            ctx.lineTo(rightX, midY + amp + 12);
            if (pipeMode === 'closed') {
              ctx.moveTo(leftX, midY - amp - 12);
              ctx.lineTo(leftX, midY + amp + 12);
            }
            ctx.stroke();
          } else {
            ctx.fillStyle = '#475569';
            ctx.fillRect(leftX - 8, midY - 38, 10, 76);
            ctx.fillRect(rightX - 2, midY - 38, 10, 76);
          }

          // Envelope ghost & oscillating wave
          const envFn = (u: number) => {
            if (pipeMode === 'string') return Math.sin(u * harmonic * Math.PI);
            if (pipeMode === 'open') return Math.cos(u * harmonic * Math.PI);
            return Math.sin(u * (effN * 0.5) * Math.PI);
          };

          for (const sgn of [1, -1]) {
            ctx.strokeStyle = 'rgba(2,132,199,0.28)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) {
              const u = i / 160;
              const x = leftX + u * spanW;
              const y = midY - sgn * envFn(u) * amp;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);

          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i <= 160; i++) {
            const u = i / 160;
            const x = leftX + u * spanW;
            const y = midY - envFn(u) * Math.cos(phase) * amp;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Label Nodes (N)
          ctx.fillStyle = '#10B981';
          ctx.font = '700 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          for (let i = 0; i <= 160; i += 2) {
            const u = i / 160;
            if (Math.abs(envFn(u)) < 0.04) {
              ctx.beginPath();
              ctx.arc(leftX + u * spanW, midY, 4.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillText('N', leftX + u * spanW, midY + 18);
            }
          }
          ctx.textAlign = 'left';

          drawBadge(ctx, width / 2, 26, `হারমোনিক: ${effN} · কম্পাঙ্ক f = ${freqHz.toFixed(0)} Hz · λ = ${lambdaM.toFixed(2)} m`, '#E11D48', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [pipeMode, harmonic, effN, freqHz, lambdaM, running, speed, theme]);

  return (
    <LabShell
      formula={pipeMode === 'closed' ? 'f = (2n−1)v / 4L' : 'f = nv / 2L'}
      symbolGuide="N = নিস্পন্দ বিন্দু (Node) · A = সুস্পন্দ বিন্দু (Antinode)"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md cursor-pointer ${soundOn ? 'bg-emerald-500 text-[#05140C]' : 'bg-[#191F2E] text-slate-200 border border-[#2E384E]'}`}
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundOn ? 'সুর চালু' : 'সুর শোনো'}</span>
        </button>
      }
      onReset={() => {
        setPipeMode('string');
        setHarmonic(2);
        setLengthM(1.2);
        setSoundOn(false);
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="স্থির তরঙ্গ ও অর্গান পাইপ ল্যাব" />}
      metrics={[
        { label: 'কম্পাঙ্ক (f)', value: `${freqHz.toFixed(1)} Hz`, accentClass: 'text-rose-300' },
        { label: 'তরঙ্গদৈর্ঘ্য (λ)', value: `${lambdaM.toFixed(2)} m`, accentClass: 'text-sky-300' },
        { label: 'হারমোনিক ক্রম', value: `${effN} তম`, accentClass: 'text-emerald-300' },
        { label: 'নল/তারের দৈর্ঘ্য', value: `${lengthM.toFixed(2)} m`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              { id: 'string', label: 'টানা তার' },
              { id: 'open', label: 'খোলা পাইপ' },
              { id: 'closed', label: 'বন্ধ পাইপ' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPipeMode(item.id)}
                className={`py-2 text-xs rounded-lg border cursor-pointer ${pipeMode === item.id ? 'bg-rose-400/20 border-rose-400 text-rose-200 font-semibold' : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <LabParamControl id="sw-n" label="উপসুর / মোড (n)" value={harmonic} min={1} max={5} step={1} accent="emerald" inputMin={1} inputMax={8} onChange={setHarmonic} />
          <LabParamControl id="sw-l" label="দৈর্ঘ্য (L)" value={lengthM} min={0.4} max={2.5} step={0.1} unit="m" accent="sky" inputMin={0.1} inputMax={10} onChange={setLengthM} />
        </>
      }
      boardTip="একমুখ বন্ধ অর্গান পাইপে কেবল বিজোড় হারমোনিক (1, 3, 5...) সৃষ্টি হয়।"
    />
  );
}

/* ============================================================================
   Chapter 10 Sub-Lab B: Dew Point & Relative Humidity (Condensation Lab!)
   ============================================================================ */
export function DewPointLab() {
  const [airTempC, setAirTempC] = useState(30);
  const [dewPointC, setDewPointC] = useState(20);
  const [running, setRunning] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useLabStageTheme();

  // Magnus saturation vapor pressure (mmHg approx)
  const satVp = (t: number) => 4.58 * Math.exp((17.27 * t) / (t + 237.3));
  const fActual = satVp(Math.min(dewPointC, airTempC));
  const fSat = satVp(airTempC);
  const rh = clamp((fActual / fSat) * 100, 5, 100);
  const isCondensing = airTempC <= dewPointC;

  useEffect(() => {
    let animId = 0;
    let t = 0;

    const render = () => {
      if (running) t += 0.04;
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'sky');

          // Atmosphere chamber
          const boxX = 36;
          const boxY = 34;
          const boxW = width - 190;
          const boxH = height - 74;
          ctx.fillStyle = isCondensing
            ? isLight
              ? 'rgba(186,230,253,0.72)'
              : 'rgba(12,74,110,0.68)'
            : isLight
              ? 'rgba(255,255,255,0.65)'
              : 'rgba(15,23,42,0.58)';
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 10);
          ctx.fill();
          ctx.strokeStyle = isCondensing ? '#0284C7' : '#94A3B8';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Floating vapor molecules / condensing water droplets
          const count = Math.round(clamp(rh / 2.2, 8, 44));
          for (let i = 0; i < count; i++) {
            const mx = boxX + 20 + ((i * 73 + t * (isCondensing ? 4 : 18)) % Math.max(40, boxW - 40));
            const my = boxY + 20 + ((i * 41 + Math.sin(t + i) * 14 + (isCondensing ? t * 18 : 0)) % Math.max(40, boxH - 40));
            ctx.fillStyle = isCondensing ? '#0284C7' : 'rgba(56,189,248,0.65)';
            ctx.beginPath();
            ctx.arc(mx, my, isCondensing ? 4.4 : 3, 0, Math.PI * 2);
            ctx.fill();
          }

          // Dew layer along bottom when condensing
          if (isCondensing) {
            ctx.fillStyle = 'rgba(2,132,199,0.55)';
            ctx.fillRect(boxX + 4, boxY + boxH - 12, boxW - 8, 10);
          }

          // Thermometer on right
          const tx = width - 92;
          const th = height - 104;
          const ty = 46;
          ctx.fillStyle = isLight ? '#E2E8F0' : '#1E293B';
          ctx.beginPath();
          ctx.roundRect(tx - 10, ty, 20, th, 10);
          ctx.fill();
          const frac = clamp(airTempC / 50, 0.05, 1);
          const mercH = th * frac;
          ctx.fillStyle = isCondensing ? '#0284C7' : '#E11D48';
          ctx.beginPath();
          ctx.roundRect(tx - 6, ty + th - mercH, 12, mercH, 6);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(tx, ty + th + 6, 15, 0, Math.PI * 2);
          ctx.fill();

          drawBadge(ctx, boxX + boxW / 2, boxY + 22, isCondensing ? '★ শিশির জমছে (আর্দ্রতা ১০০%)' : `আপেক্ষিক আর্দ্রতা RH = ${rh.toFixed(1)}%`, isCondensing ? '#0284C7' : '#10B981', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [airTempC, rh, isCondensing, running, theme]);

  return (
    <LabShell
      formula="R = (f / F) × 100%"
      symbolGuide="f = শিশিরাঙ্কে সম্পৃক্ত বাষ্পচাপ · F = বায়ু তাপমাত্রায় সম্পৃক্ত বাষ্পচাপ"
      running={running}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setAirTempC(30);
        setDewPointC(20);
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="শিশিরাঙ্ক ও আপেক্ষিক আর্দ্রতা ল্যাব" />}
      metrics={[
        { label: 'আপেক্ষিক আর্দ্রতা', value: `${rh.toFixed(1)}%`, accentClass: isCondensing ? 'text-sky-300' : 'text-emerald-300' },
        { label: 'সম্পৃক্ত বাষ্পচাপ (F)', value: `${fSat.toFixed(1)} mmHg`, accentClass: 'text-rose-300' },
        { label: 'শিশিরাঙ্ক বাষ্পচাপ (f)', value: `${fActual.toFixed(1)} mmHg`, accentClass: 'text-sky-300' },
        { label: 'অবস্থা', value: isCondensing ? 'শিশির জমছে' : 'অসম্পৃক্ত বায়ু', accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <LabParamControl id="dp-at" label="বায়ুর তাপমাত্রা" value={airTempC} min={5} max={45} step={1} unit="°C" accent="rose" inputMin={0} inputMax={60} onChange={setAirTempC} />
          <LabParamControl id="dp-dt" label="শিশিরাঙ্ক (Dew Point)" value={dewPointC} min={0} max={35} step={1} unit="°C" accent="sky" inputMin={0} inputMax={50} onChange={setDewPointC} />
        </>
      }
      boardTip="বায়ুর তাপমাত্রা কমে শিশিরাঙ্কে পৌঁছালে বাষ্প সম্পৃক্ত হয় (RH = 100%) এবং শিশির জমতে শুরু করে।"
    />
  );
}
