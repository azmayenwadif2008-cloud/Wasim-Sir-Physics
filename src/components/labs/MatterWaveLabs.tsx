import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Snowflake, Volume2, VolumeX } from 'lucide-react';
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
  getPointerPos,
  playSoftSound,
  prepareCanvas,
} from './labCanvasUtils';
import { LabParamControl, LabShell, useLabStageTheme } from './LabShell';

/* ============================================================================
   Chapter 06: PhET Gravity & Orbits (Real 2-Body Integration + Drag Velocity!)
   ============================================================================ */
export function GravityOrbitLab() {
  const [altitudeKm, setAltitudeKm] = useState(1400);
  const [launchSpeedKmS, setLaunchSpeedKmS] = useState(7.2);
  const [planet, setPlanet] = useState<'earth' | 'moon' | 'jupiter'>('earth');
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [draggingVel, setDraggingVel] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const satRef = useRef({ x: 1, y: 0, vx: 0, vy: 1, crashed: false });
  const trailRef = useRef<{ x: number; y: number }[]>([]);
  const viewRef = useRef({ cx: 240, cy: 200, pxPerR: 48, vxTipX: 0, vxTipY: 0 });

  const planetSpec = {
    earth: { label: 'পৃথিবী', rKm: 6400, gm: 3.986e5, g0: 9.8, c1: '#7DD3FC', c2: '#0284C7', c3: '#0C4A6E' },
    moon: { label: 'চাঁদ', rKm: 1737, gm: 4.904e3, g0: 1.62, c1: '#F1F5F9', c2: '#94A3B8', c3: '#334155' },
    jupiter: { label: 'বৃহস্পতি', rKm: 69911, gm: 1.267e8, g0: 24.8, c1: '#FDE68A', c2: '#D97706', c3: '#78350F' },
  }[planet];

  const metrics = useMemo(() => {
    const r = planetSpec.rKm + altitudeKm;
    const gPrime = planetSpec.g0 * Math.pow(planetSpec.rKm / r, 2);
    const vOrbital = Math.sqrt(planetSpec.gm / r);
    const vEscape = Math.sqrt((2 * planetSpec.gm) / r);
    const periodMin = (2 * Math.PI * Math.sqrt(Math.pow(r, 3) / planetSpec.gm)) / 60;
    const isEscaping = launchSpeedKmS >= vEscape;
    return { r, gPrime, vOrbital, vEscape, periodMin, isEscaping };
  }, [altitudeKm, launchSpeedKmS, planetSpec]);

  const resetOrbit = (alt = altitudeKm, v = launchSpeedKmS, p = planet) => {
    const spec = {
      earth: { rKm: 6400, gm: 3.986e5 },
      moon: { rKm: 1737, gm: 4.904e3 },
      jupiter: { rKm: 69911, gm: 1.267e8 },
    }[p];
    const rNorm = 1.3 + (clamp(alt, 200, 36000) / 36000) * 1.4;
    const vCircKmS = Math.sqrt(spec.gm / (spec.rKm + alt));
    const vNorm = (v / Math.max(0.01, vCircKmS)) / Math.sqrt(rNorm);
    satRef.current = { x: rNorm, y: 0, vx: 0, vy: -vNorm, crashed: false };
    trailRef.current = [{ x: rNorm, y: 0 }];
  };

  useEffect(() => {
    resetOrbit(altitudeKm, launchSpeedKmS, planet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [altitudeKm, launchSpeedKmS, planet]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * simSpeed;
      last = now;

      const s = satRef.current;
      if (running && !draggingVel && !s.crashed) {
        const sub = 8;
        const h = (dt * 1.6) / sub;
        for (let i = 0; i < sub; i++) {
          const r2 = s.x * s.x + s.y * s.y;
          const r = Math.sqrt(r2);
          if (r <= 1.0) {
            s.crashed = true;
            break;
          }
          const invR3 = -1 / (r2 * r);
          const ax = s.x * invR3;
          const ay = s.y * invR3;
          s.vx += ax * h;
          s.vy += ay * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          if (r > 7.5) break;
        }
        trailRef.current.push({ x: s.x, y: s.y });
        if (trailRef.current.length > 180) trailRef.current.shift();
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const cx = width / 2;
          const cy = height / 2;
          const pxPerR = Math.min(width, height) * 0.145;
          viewRef.current = { ...viewRef.current, cx, cy, pxPerR };

          drawLabBackdrop(ctx, width, height, 'dark', 'space');

          // Starfield
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          for (let i = 0; i < 42; i++) {
            const sx = ((i * 193) % (width - 10)) + 5;
            const sy = ((i * 97) % (height - 10)) + 5;
            ctx.globalAlpha = 0.25 + ((i * 29) % 70) / 100;
            ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1.2, i % 5 === 0 ? 2 : 1.2);
          }
          ctx.globalAlpha = 1;

          // Reference circular orbit dashed ring
          const rRef = (1.3 + (clamp(altitudeKm, 200, 36000) / 36000) * 1.4) * pxPerR;
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(56,189,248,0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rRef, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Orbit trajectory trail
          if (trailRef.current.length > 1) {
            ctx.strokeStyle = metrics.isEscaping ? '#FB7185' : '#38BDF8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            trailRef.current.forEach((pt, idx) => {
              const px = cx + pt.x * pxPerR;
              const py = cy + pt.y * pxPerR;
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
          }

          // Atmospheric glow halo around planet
          const atmoGrad = ctx.createRadialGradient(cx, cy, pxPerR * 0.9, cx, cy, pxPerR * 1.48);
          atmoGrad.addColorStop(
            0,
            planet === 'jupiter'
              ? 'rgba(251,191,36,0.34)'
              : planet === 'moon'
                ? 'rgba(203,213,225,0.22)'
                : 'rgba(56,189,248,0.42)',
          );
          atmoGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = atmoGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, pxPerR * 1.48, 0, Math.PI * 2);
          ctx.fill();

          // Planet globe with continents / craters / cloud bands & sunlit terminator
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, pxPerR, 0, Math.PI * 2);
          ctx.clip();

          const pGrad = ctx.createRadialGradient(
            cx - pxPerR * 0.34,
            cy - pxPerR * 0.34,
            4,
            cx,
            cy,
            pxPerR * 1.08,
          );
          pGrad.addColorStop(0, planetSpec.c1);
          pGrad.addColorStop(0.55, planetSpec.c2);
          pGrad.addColorStop(1, planetSpec.c3);
          ctx.fillStyle = pGrad;
          ctx.fillRect(cx - pxPerR, cy - pxPerR, pxPerR * 2, pxPerR * 2);

          if (planet === 'earth') {
            // Subtle stylized green continents & swirling cloud wisps
            ctx.fillStyle = 'rgba(34,197,94,0.58)';
            ctx.beginPath();
            ctx.ellipse(cx - pxPerR * 0.25, cy - pxPerR * 0.16, pxPerR * 0.28, pxPerR * 0.18, -0.4, 0, Math.PI * 2);
            ctx.ellipse(cx + pxPerR * 0.28, cy + pxPerR * 0.12, pxPerR * 0.24, pxPerR * 0.3, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.beginPath();
            ctx.ellipse(cx - pxPerR * 0.1, cy - pxPerR * 0.38, pxPerR * 0.45, pxPerR * 0.08, 0.12, 0, Math.PI * 2);
            ctx.ellipse(cx + pxPerR * 0.18, cy + pxPerR * 0.3, pxPerR * 0.38, pxPerR * 0.07, -0.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (planet === 'moon') {
            ctx.fillStyle = 'rgba(51,65,85,0.34)';
            for (const [ox, oy, r] of [
              [-0.28, -0.18, 0.14],
              [0.2, 0.12, 0.18],
              [-0.08, 0.32, 0.1],
              [0.32, -0.28, 0.09],
            ]) {
              ctx.beginPath();
              ctx.arc(cx + ox * pxPerR, cy + oy * pxPerR, r * pxPerR, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // Jupiter banded gas stripes & Great Red Spot
            ctx.fillStyle = 'rgba(180,83,9,0.38)';
            for (const by of [-0.52, -0.22, 0.12, 0.42]) {
              ctx.fillRect(cx - pxPerR, cy + by * pxPerR, pxPerR * 2, pxPerR * 0.14);
            }
            ctx.fillStyle = 'rgba(190,18,60,0.62)';
            ctx.beginPath();
            ctx.ellipse(cx + pxPerR * 0.24, cy + pxPerR * 0.22, pxPerR * 0.22, pxPerR * 0.11, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Night-side terminator shadow
          const shadeGrad = ctx.createRadialGradient(
            cx - pxPerR * 0.45,
            cy - pxPerR * 0.35,
            pxPerR * 0.3,
            cx,
            cy,
            pxPerR * 1.15,
          );
          shadeGrad.addColorStop(0, 'rgba(0,0,0,0)');
          shadeGrad.addColorStop(0.75, 'rgba(2,6,23,0.18)');
          shadeGrad.addColorStop(1, 'rgba(2,6,23,0.68)');
          ctx.fillStyle = shadeGrad;
          ctx.fillRect(cx - pxPerR, cy - pxPerR, pxPerR * 2, pxPerR * 2);
          ctx.restore();

          ctx.strokeStyle = 'rgba(125,211,252,0.52)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, pxPerR, 0, Math.PI * 2);
          ctx.stroke();

          // Satellite
          const sx = cx + s.x * pxPerR;
          const sy = cy + s.y * pxPerR;

          if (showVectors && !s.crashed) {
            const gravAngle = Math.atan2(cy - sy, cx - sx);
            const gLen = clamp(65 / Math.max(1, Math.hypot(s.x, s.y)), 18, 56);
            drawArrow(ctx, sx, sy, sx + Math.cos(gravAngle) * gLen, sy + Math.sin(gravAngle) * gLen, '#FB7185', 2.4, 7);

            const vTipX = sx + s.vx * 48;
            const vTipY = sy + s.vy * 48;
            viewRef.current.vxTipX = vTipX;
            viewRef.current.vxTipY = vTipY;
            drawArrow(ctx, sx, sy, vTipX, vTipY, '#34D399', 2.4, 7);
            drawDragHandle(ctx, vTipX, vTipY, '#34D399', draggingVel, 6);
          }

          // Detailed satellite: solar arrays with cell grid + golden foil bus + antenna dish
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(Math.atan2(s.vy, s.vx));
          ctx.fillStyle = '#0369A1';
          ctx.strokeStyle = '#7DD3FC';
          ctx.lineWidth = 0.8;
          ctx.fillRect(-16, -4, 10, 8);
          ctx.strokeRect(-16, -4, 10, 8);
          ctx.fillRect(6, -4, 10, 8);
          ctx.strokeRect(6, -4, 10, 8);
          // Golden thermal bus
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(-4.5, -5.5, 9, 11);
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(-2.5, -3.5, 3, 7);
          // Parabolic dish
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(0, -8, 3.2, 0.2, Math.PI - 0.2);
          ctx.stroke();
          ctx.restore();

          drawBadge(
            ctx,
            width / 2,
            26,
            s.crashed
              ? 'ভূপৃষ্ঠে আছড়ে পড়েছে! (বেগ বাড়াও)'
              : metrics.isEscaping
                ? 'মুক্তিবেগ অতিক্রম! (কক্ষপথ ছেড়ে পালাচ্ছে)'
                : Math.abs(launchSpeedKmS - metrics.vOrbital) < 0.35
                  ? '✓ প্রায় বৃত্তাকার কক্ষপথ'
                  : 'উপবৃত্তাকার কক্ষপথ',
            s.crashed || metrics.isEscaping ? '#FB7185' : '#34D399',
            width,
            height,
            false,
          );
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [altitudeKm, launchSpeedKmS, planet, planetSpec, running, simSpeed, draggingVel, showVectors, metrics]);

  return (
    <LabShell
      forceSpaceTheme
      formula="v_c = √(GM / r) · v_e = √(2GM / r)"
      symbolGuide="v_c = কক্ষীয় বেগ · v_e = মুক্তিবেগ · g′ = উচ্চতায় ত্বরণ"
      dragHint="সবুজ বেগ-তীরের মাথা টেনে উপগ্রহের গতি বদলাও"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setPlanet('earth');
        setAltitudeKm(1400);
        setLaunchSpeedKmS(7.2);
        resetOrbit(1400, 7.2, 'earth');
        setRunning(true);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (!canvasRef.current) return;
            const { x, y } = getPointerPos(canvasRef.current, e);
            if (Math.hypot(x - viewRef.current.vxTipX, y - viewRef.current.vxTipY) < 28) {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDraggingVel(true);
            }
          }}
          onPointerMove={(e) => {
            if (!draggingVel || !canvasRef.current) return;
            const { x, y } = getPointerPos(canvasRef.current, e);
            const sx = viewRef.current.cx + satRef.current.x * viewRef.current.pxPerR;
            const sy = viewRef.current.cy + satRef.current.y * viewRef.current.pxPerR;
            const dx = x - sx;
            const dy = y - sy;
            satRef.current.vx = clamp(dx / 48, -2.5, 2.5);
            satRef.current.vy = clamp(dy / 48, -2.5, 2.5);
            const nextV = Number(
              clamp(Math.hypot(satRef.current.vx, satRef.current.vy) * metrics.vOrbital * 1.15, 1.5, metrics.vEscape * 1.3).toFixed(1),
            );
            setLaunchSpeedKmS(nextV);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingVel(false);
          }}
          className={`w-full h-full block touch-none ${draggingVel ? 'cursor-grabbing' : 'cursor-pointer'}`}
          aria-label="উপগ্রহ কক্ষপথ ও মুক্তিবেগ সিমুলেশন"
        />
      }
      metrics={[
        { label: 'অভিকর্ষজ ত্বরণ (g′)', value: `${metrics.gPrime.toFixed(2)} m/s²`, accentClass: 'text-sky-300' },
        { label: 'কক্ষীয় বেগ (v_c)', value: `${metrics.vOrbital.toFixed(2)} km/s`, accentClass: 'text-emerald-300' },
        { label: 'মুক্তিবেগ (v_e)', value: `${metrics.vEscape.toFixed(2)} km/s`, accentClass: 'text-rose-300' },
        { label: 'আবর্তনকাল (T)', value: `${(metrics.periodMin / 60).toFixed(2)} hr`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {(['earth', 'moon', 'jupiter'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPlanet(p);
                  const presetV = p === 'moon' ? 1.5 : p === 'jupiter' ? 40 : 7.2;
                  setLaunchSpeedKmS(presetV);
                }}
                className={`py-2 text-xs rounded-lg border cursor-pointer ${
                  planet === p
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200 font-semibold'
                    : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                }`}
              >
                {p === 'earth' ? 'পৃথিবী' : p === 'moon' ? 'চাঁদ' : 'বৃহস্পতি'}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>মহাকর্ষ ও বেগ ভেক্টর দেখাও</span>
            <input type="checkbox" checked={showVectors} onChange={(e) => setShowVectors(e.target.checked)} className="accent-emerald-400 w-4 h-4" />
          </label>
          <LabParamControl id="g-h" label="উচ্চতা (h)" value={altitudeKm} min={200} max={36000} step={200} unit="km" accent="sky" inputMin={50} inputMax={100000} onChange={setAltitudeKm} />
          <LabParamControl id="g-v" label="নিক্ষেপণ বেগ (v)" value={launchSpeedKmS} min={0.8} max={planet === 'jupiter' ? 70 : 14} step={0.1} unit="km/s" accent="emerald" inputMin={0.2} inputMax={120} onChange={setLaunchSpeedKmS} />
        </>
      }
      boardTip="মুক্তিবেগ v_e = √2 × v_c; বেগ v_c হলে বৃত্তাকার, এর কম হলে উপবৃত্তাকার/পতন এবং v_e বা তার বেশি হলে উপগ্রহ পৃথিবী ছেড়ে চলে যায়।"
    />
  );
}

/* ============================================================================
   Chapter 07 Sub-Lab A: Young's Modulus (Slotted Weights + Stress-Strain Graph!)
   ============================================================================ */
export function YoungModulusLab() {
  const [massKg, setMassKg] = useState(12);
  const [lengthM, setLengthM] = useState(2.5);
  const [diameterMm, setDiameterMm] = useState(1.0);
  const [material, setMaterial] = useState<'steel' | 'copper' | 'aluminum'>('steel');
  const [draggingWeight, setDraggingWeight] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ y: number; m: number } | null>(null);
  const theme = useLabStageTheme();

  const materials = {
    steel: { label: 'ইস্পাত', y: 20e10, limitMPa: 250, color: '#0284C7' },
    copper: { label: 'তামা', y: 12e10, limitMPa: 140, color: '#D97706' },
    aluminum: { label: 'অ্যালুমিনিয়াম', y: 7e10, limitMPa: 110, color: '#7C3AED' },
  } as const;

  const metrics = useMemo(() => {
    const mat = materials[material];
    const radiusM = (diameterMm / 2) * 1e-3;
    const area = Math.PI * radiusM * radiusM;
    const force = massKg * 9.8;
    const stressMPa = force / area / 1e6;
    const strain = force / area / mat.y;
    const deltaLMm = strain * lengthM * 1000;
    const isElasticExceeded = stressMPa > mat.limitMPa;
    return { stressMPa, strain, deltaLMm, mat, isElasticExceeded };
  }, [massKg, lengthM, diameterMm, material]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 28, isLight);

    const rigX = width * 0.28;
    const topY = 38;
    const baseWireH = 100 + (lengthM / 5) * 70;
    const stretchPx = Math.min(54, metrics.deltaLMm * 14);
    const weightY = topY + baseWireH + stretchPx;

    // Brushed steel overhead girder & bolted brass wire clamp
    const beamGrad = ctx.createLinearGradient(0, topY - 18, 0, topY);
    beamGrad.addColorStop(0, isLight ? '#64748B' : '#475569');
    beamGrad.addColorStop(0.5, isLight ? '#334155' : '#1E293B');
    beamGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.roundRect(rigX - 60, topY - 18, 120, 18, 3);
    ctx.fill();
    drawBolt(ctx, rigX - 46, topY - 9, 3.2);
    drawBolt(ctx, rigX + 46, topY - 9, 3.2);
    // Brass chuck holding wire
    ctx.fillStyle = '#D97706';
    ctx.fillRect(rigX - 8, topY - 2, 16, 10);
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1;
    ctx.strokeRect(rigX - 8, topY - 2, 16, 10);

    // Wire with metallic specular edge
    ctx.strokeStyle = metrics.isElasticExceeded ? '#E11D48' : metrics.mat.color;
    ctx.lineWidth = Math.max(2.6, diameterMm * 3.1);
    ctx.beginPath();
    ctx.moveTo(rigX, topY + 6);
    ctx.lineTo(rigX, weightY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rigX - 0.8, topY + 6);
    ctx.lineTo(rigX - 0.8, weightY);
    ctx.stroke();

    // Brass hanger hook
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(rigX, weightY - 3, 5, Math.PI, 0, true);
    ctx.stroke();

    // Slotted brass / cast-iron weights with floor contact shadow
    const count = Math.min(7, Math.max(1, Math.ceil(massKg / 4)));
    drawContactShadow(ctx, rigX, weightY + count * 11 + 24, 34, 7, 0.22);
    for (let i = 0; i < count; i++) {
      const wy = weightY + i * 11;
      const g = ctx.createLinearGradient(rigX - 28, 0, rigX + 28, 0);
      g.addColorStop(0, i % 2 === 0 ? '#78350F' : '#1E293B');
      g.addColorStop(0.32, i % 2 === 0 ? '#FDE68A' : '#94A3B8');
      g.addColorStop(0.68, i % 2 === 0 ? '#D97706' : '#475569');
      g.addColorStop(1, i % 2 === 0 ? '#451A03' : '#0F172A');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(rigX - 28, wy, 56, 9.8, 2.5);
      ctx.fill();
      ctx.strokeStyle = draggingWeight ? '#F59E0B' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    drawDragHandle(ctx, rigX, weightY + count * 11 + 8, '#F59E0B', draggingWeight, 6.5);
    drawBadge(ctx, rigX, weightY + count * 11 + 26, `${massKg} kg`, '#F59E0B', width, height, isLight);

    // Live Stress-Strain Graph on Right
    const gx = width * 0.5;
    const gy = 54;
    const gw = width * 0.44;
    const gh = height - 110;
    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(11,16,27,0.85)';
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.18)' : 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 1.2;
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

    // Elastic linear line + yield curve
    const maxStressPlot = 360;
    const maxStrainPlot = 0.004;
    const limFracX = clamp(metrics.mat.limitMPa / metrics.mat.y / maxStrainPlot, 0.1, 0.72);
    const limFracY = clamp(metrics.mat.limitMPa / maxStressPlot, 0.1, 0.85);
    ctx.strokeStyle = metrics.mat.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + limFracX * pw, ay - limFracY * ph);
    ctx.quadraticCurveTo(
      ax + (limFracX + 0.16) * pw,
      ay - (limFracY + 0.06) * ph,
      ax + pw * 0.95,
      ay - (limFracY + 0.02) * ph,
    );
    ctx.stroke();

    // Current operating point
    const ptX = clamp(ax + (metrics.strain / maxStrainPlot) * pw, ax, ax + pw);
    const ptY = clamp(ay - (metrics.stressMPa / maxStressPlot) * ph, gy + 20, ay);
    ctx.fillStyle = metrics.isElasticExceeded ? '#E11D48' : '#16A34A';
    ctx.beginPath();
    ctx.arc(ptX, ptY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText('পীড়ন বনাম বিকৃতি লেখচিত্র', gx + 12, gy + 15);
    ctx.fillText('বিকৃতি (Strain)', ax + pw / 2 - 36, ay + 18);

    drawBadge(
      ctx,
      gx + gw / 2,
      height - 22,
      metrics.isElasticExceeded ? '▲ স্থিতিস্থাপক সীমা অতিক্রম!' : `ΔL = ${metrics.deltaLMm.toFixed(2)} mm`,
      metrics.isElasticExceeded ? '#E11D48' : '#16A34A',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [massKg, lengthM, diameterMm, metrics, draggingWeight, theme]);

  return (
    <LabShell
      formula="Y = (F L) / (A ΔL)"
      symbolGuide="F = mg · A = πr² · Y = ইয়ং গুণাঙ্ক"
      dragHint="ঝুলানো ওজন ধরে নিচে টানলে ভর ও প্রসারণ বাড়বে"
      onReset={() => {
        setMassKg(12);
        setLengthM(2.5);
        setDiameterMm(1.0);
        setMaterial('steel');
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragStartRef.current = { y: e.clientY, m: massKg };
            setDraggingWeight(true);
          }}
          onPointerMove={(e) => {
            if (!dragStartRef.current) return;
            const dy = e.clientY - dragStartRef.current.y;
            setMassKg(Math.round(clamp(dragStartRef.current.m + dy * 0.14, 1, 30)));
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            dragStartRef.current = null;
            setDraggingWeight(false);
          }}
          className={`w-full h-full block touch-none ${draggingWeight ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="ইয়ং গুণাঙ্ক ও তারের প্রসারণ সিমুলেশন"
        />
      }
      metrics={[
        { label: 'পীড়ন (Stress)', value: `${metrics.stressMPa.toFixed(1)} MPa`, accentClass: 'text-sky-300' },
        { label: 'বিকৃতি (Strain)', value: metrics.strain.toExponential(2), accentClass: 'text-amber-300' },
        { label: 'দৈর্ঘ্য বৃদ্ধি (ΔL)', value: `${metrics.deltaLMm.toFixed(2)} mm`, accentClass: 'text-rose-300' },
        { label: 'অবস্থা', value: metrics.isElasticExceeded ? 'সীমা অতিক্রম' : 'স্থিতিস্থাপক', accentClass: metrics.isElasticExceeded ? 'text-rose-300' : 'text-emerald-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {(['steel', 'copper', 'aluminum'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setMaterial(key)}
                className={`px-2 py-2 text-xs rounded-lg border cursor-pointer ${
                  material === key
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                    : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                }`}
              >
                {materials[key].label}
              </button>
            ))}
          </div>
          <LabParamControl id="ym-m" label="ঝুলানো ভর (m)" value={massKg} min={1} max={30} step={1} unit="kg" inputMin={0.5} inputMax={200} onChange={setMassKg} />
          <LabParamControl id="ym-l" label="আদি দৈর্ঘ্য (L)" value={lengthM} min={0.5} max={5.0} step={0.1} unit="m" accent="sky" inputMin={0.2} inputMax={20} onChange={setLengthM} />
          <LabParamControl id="ym-d" label="তারের ব্যাস (d)" value={diameterMm} min={0.4} max={3.0} step={0.1} unit="mm" accent="emerald" inputMin={0.1} inputMax={10} onChange={setDiameterMm} />
        </>
      }
      boardTip="ইস্পাতের ইয়ং গুণাঙ্ক (20×10¹⁰ Pa) বেশি হওয়ায় একই ভরে ইস্পাতের প্রসারণ তামা ও অ্যালুমিনিয়ামের তুলনায় কম হয়।"
    />
  );
}

/* ============================================================================
   Chapter 07 Sub-Lab B: Capillary Rise & Mercury Depression (Draggable Tube!)
   ============================================================================ */
export function CapillaryRiseLab() {
  const [radiusMm, setRadiusMm] = useState(0.4);
  const [surfaceTension, setSurfaceTension] = useState(0.073);
  const [contactAngleDeg, setContactAngleDeg] = useState(0);
  const [liquid, setLiquid] = useState<'water' | 'alcohol' | 'mercury'>('water');
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useLabStageTheme();

  const rho = liquid === 'mercury' ? 13600 : liquid === 'alcohol' ? 790 : 1000;
  const thetaRad = (contactAngleDeg * Math.PI) / 180;
  const hM = (2 * surfaceTension * Math.cos(thetaRad)) / (radiusMm * 1e-3 * rho * 9.8);
  const hMm = hM * 1000;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 28, isLight);

    const beakerW = Math.min(260, width * 0.5);
    const beakerH = height * 0.52;
    const beakerX = (width - beakerW) / 2;
    const beakerY = height * 0.36;
    const waterBaseY = beakerY + 46;

    // Contact shadow & wooden lab bench top beneath beaker
    drawContactShadow(ctx, width / 2, beakerY + beakerH + 6, beakerW * 0.56, 10, 0.28);
    const benchGrad = ctx.createLinearGradient(0, beakerY + beakerH, 0, beakerY + beakerH + 14);
    benchGrad.addColorStop(0, isLight ? '#B45309' : '#334155');
    benchGrad.addColorStop(1, isLight ? '#78350F' : '#0F172A');
    ctx.fillStyle = benchGrad;
    ctx.fillRect(0, beakerY + beakerH + 1, width, height - (beakerY + beakerH + 1));

    // Liquid color
    const col1 = liquid === 'mercury' ? '#CBD5E1' : liquid === 'alcohol' ? '#6EE7B7' : '#7DD3FC';
    const col2 = liquid === 'mercury' ? '#475569' : liquid === 'alcohol' ? '#059669' : '#0284C7';

    // Beaker liquid
    const lGrad = ctx.createLinearGradient(0, waterBaseY, 0, beakerY + beakerH);
    lGrad.addColorStop(0, col1);
    lGrad.addColorStop(1, col2);
    ctx.globalAlpha = liquid === 'mercury' ? 0.94 : 0.78;
    ctx.fillStyle = lGrad;
    ctx.fillRect(beakerX + 2, waterBaseY, beakerW - 4, beakerY + beakerH - waterBaseY - 2);
    ctx.globalAlpha = 1;
    // Liquid top surface sheen line
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(beakerX + 3, waterBaseY, beakerW - 6, 3);

    // Glossy glass sheen & graduation marks on beaker
    drawGlassSheen(ctx, beakerX + 3, beakerY + 2, beakerW - 6, beakerH - 4);
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.28)' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.2;
    for (let gy = beakerY + 26; gy < beakerY + beakerH - 12; gy += 18) {
      ctx.beginPath();
      ctx.moveTo(beakerX + 8, gy);
      ctx.lineTo(beakerX + 22, gy);
      ctx.stroke();
    }

    // Thick glass Beaker wall
    ctx.strokeStyle = isLight ? '#334155' : '#94A3B8';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(beakerX - 4, beakerY);
    ctx.lineTo(beakerX, beakerY + 5);
    ctx.lineTo(beakerX, beakerY + beakerH);
    ctx.lineTo(beakerX + beakerW, beakerY + beakerH);
    ctx.lineTo(beakerX + beakerW, beakerY + 5);
    ctx.lineTo(beakerX + beakerW + 4, beakerY);
    ctx.stroke();

    // Capillary Glass Tube
    const tubeX = width / 2;
    const tubeW = clamp(radiusMm * 32, 12, 62);
    const risePx = clamp((hMm / 60) * 110, -42, 118);
    const colTopY = waterBaseY - risePx;

    ctx.fillStyle = isLight ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.55)';
    ctx.fillRect(tubeX - tubeW / 2, 26, tubeW, beakerY + beakerH - 42);

    ctx.fillStyle = lGrad;
    const fillTop = Math.min(colTopY, waterBaseY);
    const fillBot = Math.max(waterBaseY, colTopY) + (colTopY > waterBaseY ? 0 : 0);
    if (colTopY <= waterBaseY) {
      ctx.fillRect(tubeX - tubeW / 2 + 1.5, fillTop, tubeW - 3, waterBaseY - fillTop);
    } else {
      ctx.fillStyle = isLight ? '#F8FAFC' : '#0B101B';
      ctx.fillRect(tubeX - tubeW / 2 + 1.5, waterBaseY, tubeW - 3, fillBot - waterBaseY);
    }

    // Concave vs Convex meniscus
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (contactAngleDeg < 90) {
      ctx.arc(tubeX, colTopY, tubeW / 2 - 2, 0, Math.PI, false);
    } else {
      ctx.arc(tubeX, colTopY + 8, tubeW / 2 - 2, Math.PI, 0, false);
    }
    ctx.stroke();

    // Glass walls + capillary sheen
    drawGlassSheen(ctx, tubeX - tubeW / 2 + 1, 28, tubeW - 2, beakerY + beakerH - 46);
    ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tubeX - tubeW / 2, 26);
    ctx.lineTo(tubeX - tubeW / 2, beakerY + beakerH - 16);
    ctx.moveTo(tubeX + tubeW / 2, 26);
    ctx.lineTo(tubeX + tubeW / 2, beakerY + beakerH - 16);
    ctx.stroke();
    // Brass retort clamp arm holding tube near top
    ctx.fillStyle = '#B45309';
    ctx.fillRect(tubeX - tubeW / 2 - 42, 42, 42, 6);
    ctx.fillRect(tubeX - tubeW / 2 - 4, 38, 8, 14);

    // Surface tension force arrows
    drawArrow(
      ctx,
      tubeX - tubeW / 2,
      colTopY,
      tubeX - tubeW / 2 - 18 * Math.sin(thetaRad),
      colTopY - 22 * Math.cos(thetaRad),
      '#F59E0B',
      2.2,
      6,
    );
    drawArrow(
      ctx,
      tubeX + tubeW / 2,
      colTopY,
      tubeX + tubeW / 2 + 18 * Math.sin(thetaRad),
      colTopY - 22 * Math.cos(thetaRad),
      '#F59E0B',
      2.2,
      6,
    );

    // Drag handle on right wall of tube to resize radius
    drawDragHandle(ctx, tubeX + tubeW / 2, 66, '#0284C7', dragging, 7);

    drawBadge(
      ctx,
      tubeX + tubeW / 2 + 54,
      (waterBaseY + colTopY) / 2,
      `h = ${hMm.toFixed(1)} mm`,
      '#E11D48',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [radiusMm, surfaceTension, contactAngleDeg, liquid, hMm, thetaRad, dragging, theme]);

  return (
    <LabShell
      formula="h = (2T cosθ) / (r ρ g)"
      symbolGuide="T = পৃষ্ঠটান · r = নলের ব্যাসার্ধ · θ = স্পর্শ কোণ"
      dragHint="নলের ডান দেয়ালের নীল হ্যান্ডেল টেনে নল মোটা-সরু করো"
      onReset={() => {
        setLiquid('water');
        setRadiusMm(0.4);
        setSurfaceTension(0.073);
        setContactAngleDeg(0);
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
            const { x } = getPointerPos(canvasRef.current, e);
            const dist = Math.abs(x - canvasRef.current.clientWidth / 2);
            setRadiusMm(Math.round(clamp(dist / 16, 0.2, 1.5) * 20) / 20);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ew-resize'}`}
          aria-label="কৈশিক নল উত্থান ও অবনমন সিমুলেশন"
        />
      }
      metrics={[
        { label: hMm >= 0 ? 'উত্থান (h)' : 'অবনমন (h)', value: `${hMm.toFixed(1)} mm`, accentClass: 'text-rose-300' },
        { label: 'ব্যাসার্ধ (r)', value: `${radiusMm} mm`, accentClass: 'text-sky-300' },
        { label: 'পৃষ্ঠটান (T)', value: `${surfaceTension} N/m`, accentClass: 'text-emerald-300' },
        { label: 'স্পর্শ কোণ (θ)', value: `${contactAngleDeg}°`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'water', label: 'পানি', t: 0.073, th: 0 },
                { id: 'alcohol', label: 'অ্যালকোহল', t: 0.022, th: 0 },
                { id: 'mercury', label: 'পারদ', t: 0.485, th: 138 },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setLiquid(item.id);
                  setSurfaceTension(item.t);
                  setContactAngleDeg(item.th);
                }}
                className={`py-2 text-xs rounded-lg border cursor-pointer ${
                  liquid === item.id
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                    : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <LabParamControl id="cp-r" label="নলের ব্যাসার্ধ (r)" value={radiusMm} min={0.2} max={1.5} step={0.05} unit="mm" accent="sky" inputMin={0.05} inputMax={5} onChange={setRadiusMm} />
          <LabParamControl id="cp-t" label="পৃষ্ঠটান (T)" value={surfaceTension} min={0.02} max={0.55} step={0.005} unit="N/m" accent="emerald" inputMin={0.005} inputMax={1} onChange={setSurfaceTension} />
          <LabParamControl id="cp-th" label="স্পর্শ কোণ (θ)" value={contactAngleDeg} min={0} max={160} step={2} unit="°" accent="rose" inputMin={0} inputMax={175} onChange={setContactAngleDeg} />
        </>
      }
      boardTip="পানির স্পর্শ কোণ সূক্ষ্মকোণ তাই নলে পানি উপরে ওঠে (অবতল); পারদের স্থূলকোণ তাই নিচে নামে (উত্তল)।"
    />
  );
}

/* ============================================================================
   Chapter 08: Authentic PhET Pendulum Lab (Grab & Drag Bob + Nonlinear ODE!)
   ============================================================================ */
export function PendulumShmLab() {
  const [lengthM, setLengthM] = useState(1.5);
  const [gravity, setGravity] = useState(9.8);
  const [damping, setDamping] = useState(0);
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [draggingBob, setDraggingBob] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const odeRef = useRef({ theta: (25 * Math.PI) / 180, omega: 0, thermal: 0 });
  const initialERef = useRef(1);
  const geomRef = useRef({ pivotX: 240, pivotY: 36, pxLen: 160 });
  const theme = useLabStageTheme();

  const smallAnglePeriod = 2 * Math.PI * Math.sqrt(lengthM / gravity);
  const freq = 1 / smallAnglePeriod;

  useEffect(() => {
    const e0 = gravity * lengthM * (1 - Math.cos(odeRef.current.theta));
    initialERef.current = Math.max(0.01, e0);
  }, [gravity, lengthM]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * simSpeed;
      last = now;
      const st = odeRef.current;

      if (running && !draggingBob) {
        const sub = 6;
        const h = dt / sub;
        for (let i = 0; i < sub; i++) {
          const alpha = -(gravity / lengthM) * Math.sin(st.theta) - damping * st.omega;
          st.omega += alpha * h;
          st.theta += st.omega * h;
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const pivotX = width * 0.36;
          const pivotY = 40;
          const pxLen = 88 + (lengthM / 3.0) * Math.min(180, height - 150);
          geomRef.current = { pivotX, pivotY, pxLen };

          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          // Wooden/metallic overhead lab beam with pivot bolts
          const beamG = ctx.createLinearGradient(0, pivotY - 16, 0, pivotY);
          beamG.addColorStop(0, isLight ? '#92400E' : '#475569');
          beamG.addColorStop(1, isLight ? '#451A03' : '#1E293B');
          ctx.fillStyle = beamG;
          ctx.beginPath();
          ctx.roundRect(pivotX - 74, pivotY - 16, 148, 16, 3);
          ctx.fill();
          drawBolt(ctx, pivotX - 58, pivotY - 8, 3);
          drawBolt(ctx, pivotX + 58, pivotY - 8, 3);
          drawBolt(ctx, pivotX, pivotY, 4);

          // Engraved brass protractor arc right below pivot
          const proR = 54;
          ctx.save();
          ctx.strokeStyle = isLight ? 'rgba(180,83,9,0.38)' : 'rgba(251,191,36,0.34)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, proR, 0, Math.PI, false);
          ctx.stroke();
          for (let deg = -60; deg <= 60; deg += 15) {
            const rad = (deg * Math.PI) / 180;
            const r1 = deg % 30 === 0 ? proR - 9 : proR - 5;
            ctx.beginPath();
            ctx.moveTo(pivotX + Math.sin(rad) * r1, pivotY + Math.cos(rad) * r1);
            ctx.lineTo(pivotX + Math.sin(rad) * proR, pivotY + Math.cos(rad) * proR);
            ctx.stroke();
          }
          ctx.restore();

          // Reference equilibrium line
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.28)' : 'rgba(255,255,255,0.22)';
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(pivotX, pivotY + pxLen + 30);
          ctx.stroke();
          ctx.restore();

          // Arc path
          ctx.strokeStyle = isLight ? 'rgba(2,132,199,0.35)' : 'rgba(56,189,248,0.32)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(pivotX, pivotY, pxLen, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();

          const bobX = pivotX + pxLen * Math.sin(st.theta);
          const bobY = pivotY + pxLen * Math.cos(st.theta);

          // Ground contact shadow beneath swinging bob
          drawContactShadow(ctx, bobX, height - 18, 22, 5.5, 0.2);

          // Taut braided string
          ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pivotX, pivotY);
          ctx.lineTo(bobX, bobY);
          ctx.stroke();

          // Velocity tangent vector
          if (showVectors && !draggingBob) {
            const vTang = st.omega * lengthM;
            const vScale = 22;
            drawArrow(
              ctx,
              bobX,
              bobY,
              bobX + Math.cos(st.theta) * vTang * vScale,
              bobY - Math.sin(st.theta) * vTang * vScale,
              '#16A34A',
              2.5,
              7,
            );
          }

          // Glossy 3D crimson/brass metallic pendulum bob
          const bobGrad = ctx.createRadialGradient(bobX - 6, bobY - 6, 2, bobX, bobY, 17);
          bobGrad.addColorStop(0, '#FECDD3');
          bobGrad.addColorStop(0.32, '#E11D48');
          bobGrad.addColorStop(0.85, '#9F1239');
          bobGrad.addColorStop(1, '#4C0519');
          ctx.fillStyle = bobGrad;
          ctx.beginPath();
          ctx.arc(bobX, bobY, draggingBob ? 18 : 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = draggingBob ? '#FDE047' : '#FFFFFF';
          ctx.lineWidth = draggingBob ? 2.6 : 1.6;
          ctx.stroke();

          // Angle label
          const degNow = (st.theta * 180) / Math.PI;
          drawBadge(ctx, pivotX + 46, pivotY + 34, `θ=${degNow.toFixed(1)}°`, '#0284C7', width, height, isLight);

          // PhET Energy Bar Graph on right
          const ep = gravity * lengthM * (1 - Math.cos(st.theta));
          const ek = 0.5 * Math.pow(st.omega * lengthM, 2);
          const eMax = Math.max(initialERef.current, ep + ek, 0.01);
          const eTh = Math.max(0, initialERef.current - (ep + ek));
          drawEnergyBars(
            ctx,
            width - 166,
            52,
            146,
            height - 104,
            [
              { label: 'Ek', fraction: ek / eMax, color: '#10B981' },
              { label: 'Ep', fraction: ep / eMax, color: '#0284C7' },
              { label: 'তাপ', fraction: eTh / eMax, color: '#F59E0B' },
              { label: 'মোট', fraction: (ek + ep) / eMax, color: '#7C3AED' },
            ],
            isLight,
            'শক্তি রূপান্তর (J)',
          );
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [lengthM, gravity, damping, showVectors, running, simSpeed, draggingBob, theme]);

  const dragBobToPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const { x, y } = getPointerPos(canvasRef.current, e);
    const { pivotX, pivotY } = geomRef.current;
    const th = Math.atan2(x - pivotX, Math.max(12, y - pivotY));
    odeRef.current.theta = clamp(th, -1.45, 1.45);
    odeRef.current.omega = 0;
    initialERef.current = Math.max(0.01, gravity * lengthM * (1 - Math.cos(odeRef.current.theta)));
  };

  return (
    <LabShell
      formula="T = 2π √(L / g)"
      symbolGuide="L = কার্যকর দৈর্ঘ্য · T = দোলনকাল · Ek/Ep = গতি ও বিভব শক্তি"
      dragHint="লাল ববটা হাত দিয়ে টেনে যেকোনো কোণ থেকে ছেড়ে দাও"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        const st = odeRef.current;
        const h = 0.04;
        const alpha = -(gravity / lengthM) * Math.sin(st.theta) - damping * st.omega;
        st.omega += alpha * h;
        st.theta += st.omega * h;
      }}
      onReset={() => {
        setLengthM(1.5);
        setGravity(9.8);
        setDamping(0);
        odeRef.current = { theta: (25 * Math.PI) / 180, omega: 0, thermal: 0 };
        setRunning(true);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingBob(true);
            dragBobToPointer(e);
          }}
          onPointerMove={(e) => {
            if (draggingBob) dragBobToPointer(e);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingBob(false);
          }}
          className={`w-full h-full block touch-none ${draggingBob ? 'cursor-grabbing' : 'cursor-grab'}`}
          aria-label="সরল দোলক PhET সিমুলেশন"
        />
      }
      metrics={[
        { label: 'দোলনকাল (T)', value: `${smallAnglePeriod.toFixed(2)} s`, accentClass: 'text-rose-300' },
        { label: 'কম্পাঙ্ক (f)', value: `${freq.toFixed(2)} Hz`, accentClass: 'text-sky-300' },
        { label: 'দৈর্ঘ্য (L)', value: `${lengthM.toFixed(2)} m`, accentClass: 'text-emerald-300' },
        { label: 'অভিকর্ষ (g)', value: `${gravity.toFixed(2)} m/s²`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-4 gap-1">
            {[
              { label: 'পৃথিবী', g: 9.8 },
              { label: 'চাঁদ', g: 1.62 },
              { label: 'মঙ্গল', g: 3.72 },
              { label: 'বৃহঃ', g: 24.8 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setGravity(p.g)}
                className={`py-1.5 text-[11px] rounded-md border cursor-pointer ${
                  Math.abs(gravity - p.g) < 0.05
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                    : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer">
            <span>বেগ ভেক্টর দেখাও</span>
            <input type="checkbox" checked={showVectors} onChange={(e) => setShowVectors(e.target.checked)} className="accent-emerald-400 w-4 h-4" />
          </label>
          <LabParamControl id="p-l" label="কার্যকর দৈর্ঘ্য (L)" value={lengthM} min={0.4} max={3.0} step={0.1} unit="m" accent="emerald" inputMin={0.1} inputMax={20} onChange={setLengthM} />
          <LabParamControl id="p-grav" label="অভিকর্ষজ ত্বরণ (g)" value={gravity} min={1.6} max={25} step={0.1} unit="m/s²" accent="sky" inputMin={0.5} inputMax={50} onChange={setGravity} />
          <LabParamControl id="p-damp" label="বায়ু ঘর্ষণ (Damping)" value={damping} min={0} max={0.6} step={0.02} accent="rose" inputMin={0} inputMax={2} onChange={setDamping} />
        </>
      }
      boardTip="সাম্যাবস্থানে গতিশক্তি Ek সর্বোচ্চ ও বিভব শক্তি Ep শূন্য হয়; ববের ভর বাড়ালে দোলনকাল বদলায় না!"
    />
  );
}

/* ============================================================================
   Chapter 09 Sub-Lab A: Wave Beats (Real Web Audio Beats Synthesizer!)
   ============================================================================ */
export function WaveBeatsLab() {
  const [f1, setF1] = useState(256);
  const [f2, setF2] = useState(259);
  const [soundOn, setSoundOn] = useState(false);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<{ ctx: AudioContext; o1: OscillatorNode; o2: OscillatorNode; g: GainNode } | null>(null);
  const theme = useLabStageTheme();
  const beatFreq = Math.abs(f1 - f2);

  useEffect(() => {
    if (!soundOn) {
      if (audioRef.current) {
        void audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const g = ctx.createGain();
      g.gain.value = 0.08;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.frequency.value = f1;
      o2.frequency.value = f2;
      o1.connect(g);
      o2.connect(g);
      g.connect(ctx.destination);
      o1.start();
      o2.start();
      audioRef.current = { ctx, o1, o2, g };
    } catch {
      setSoundOn(false);
    }
    return () => {
      if (audioRef.current) {
        void audioRef.current.ctx.close().catch(() => {});
        audioRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundOn]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.o1.frequency.setValueAtTime(f1, audioRef.current.ctx.currentTime);
      audioRef.current.o2.frequency.setValueAtTime(f2, audioRef.current.ctx.currentTime);
    }
  }, [f1, f2]);

  useEffect(() => {
    let animId = 0;
    let phase = 0;

    const render = () => {
      if (running) phase += 0.03 * simSpeed;
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          const padX = 28;
          const plotW = width - padX * 2;
          const midY = height * 0.54;
          const amp = height * 0.24;

          ctx.strokeStyle = isLight ? '#94A3B8' : '#334155';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(padX, midY);
          ctx.lineTo(padX + plotW, midY);
          ctx.stroke();

          // Visual scaled frequencies for clear waveform display
          const v1 = 10 + ((f1 - 220) / 160) * 14;
          const v2 = v1 + (f2 - f1);

          // Subtle brass tuning forks on left & right oscillating visually
          const drawFork = (fx: number, fy: number, freq: number, color: string) => {
            const vib = running ? Math.sin(phase * (freq / 20)) * 2.2 : 0;
            ctx.save();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fx, fy + 16);
            ctx.lineTo(fx, fy + 4);
            ctx.moveTo(fx - 7 - vib, fy - 16);
            ctx.lineTo(fx - 7, fy);
            ctx.quadraticCurveTo(fx, fy + 6, fx + 7, fy);
            ctx.lineTo(fx + 7 + vib, fy - 16);
            ctx.stroke();
            ctx.fillStyle = color;
            ctx.font = '700 9px "IBM Plex Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${freq}Hz`, fx, fy + 28);
            ctx.restore();
          };
          drawFork(44, 52, f1, '#0284C7');
          drawFork(width - 44, 52, f2, '#E11D48');

          // Combined beat wave with soft oscilloscope glow
          ctx.save();
          ctx.shadowColor = '#0284C7';
          ctx.shadowBlur = isLight ? 4 : 9;
          ctx.strokeStyle = '#0284C7';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          for (let i = 0; i <= 280; i++) {
            const u = i / 280;
            const x = padX + u * plotW;
            const y = Math.sin(2 * Math.PI * (v1 * u - phase)) + Math.sin(2 * Math.PI * (v2 * u - phase));
            const py = midY - (y / 2) * amp * 1.2;
            if (i === 0) ctx.moveTo(x, py);
            else ctx.lineTo(x, py);
          }
          ctx.stroke();
          ctx.restore();

          // Dashed beat envelope
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 2;
          for (const sign of [1, -1]) {
            ctx.beginPath();
            for (let i = 0; i <= 140; i++) {
              const u = i / 140;
              const x = padX + u * plotW;
              const env = Math.abs(Math.cos(Math.PI * (v1 - v2) * u)) * amp * 1.2;
              const py = midY - sign * env;
              if (i === 0) ctx.moveTo(x, py);
              else ctx.lineTo(x, py);
            }
            ctx.stroke();
          }
          ctx.setLineDash([]);

          drawBadge(ctx, width / 2, 26, `প্রতি সেকেন্ডে বিট (N) = |${f1} − ${f2}| = ${beatFreq} Hz`, '#E11D48', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [f1, f2, beatFreq, running, simSpeed, theme]);

  return (
    <LabShell
      formula="N = |f₁ − f₂|"
      symbolGuide="f₁, f₂ = দুটি সুরশলাকার কম্পাঙ্ক · N = বিট সংখ্যা"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md cursor-pointer ${
            soundOn ? 'bg-emerald-500 text-[#05140C]' : 'bg-[#191F2E] text-slate-200 border border-[#2E384E]'
          }`}
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundOn ? 'শব্দ চালু' : 'বিট শোনো'}</span>
        </button>
      }
      onReset={() => {
        setF1(256);
        setF2(259);
        setSoundOn(false);
        setRunning(true);
      }}
      canvas={<canvas ref={canvasRef} className="w-full h-full block" aria-label="শব্দের বিট সিমুলেশন" />}
      metrics={[
        { label: 'কম্পাঙ্ক ১ (f₁)', value: `${f1} Hz`, accentClass: 'text-sky-300' },
        { label: 'কম্পাঙ্ক ২ (f₂)', value: `${f2} Hz`, accentClass: 'text-amber-300' },
        { label: 'বিট সংখ্যা (N)', value: `${beatFreq} /sec`, accentClass: 'text-rose-300' },
        { label: 'শ্রবণযোগ্যতা', value: beatFreq <= 10 ? 'স্পষ্ট শোনা যায়' : 'অস্পষ্ট (>10)', accentClass: 'text-emerald-300' },
      ]}
      controls={
        <>
          <LabParamControl id="wb-f1" label="১ম সুরশলাকা (f₁)" value={f1} min={220} max={360} step={1} unit="Hz" accent="sky" inputMin={100} inputMax={1000} onChange={setF1} />
          <LabParamControl id="wb-f2" label="২য় সুরশলাকা (f₂)" value={f2} min={220} max={360} step={1} unit="Hz" accent="rose" inputMin={100} inputMax={1000} onChange={setF2} />
        </>
      }
      boardTip="দুটি শব্দের কম্পাঙ্কের পার্থক্য ১০ এর কম হলে মানুষের কান সহজেই প্রতি সেকেন্ডের জোরে-আস্তে বিট শুনতে পায়।"
    />
  );
}

/* ============================================================================
   Chapter 09 Sub-Lab B: Doppler Effect (Drag Observer + Real Siren Audio!)
   ============================================================================ */
export function DopplerEffectLab() {
  const [sourceSpeed, setSourceSpeed] = useState(55);
  const [originalFreq, setOriginalFreq] = useState(440);
  const [observerXRatio, setObserverXRatio] = useState(0.78);
  const [soundOn, setSoundOn] = useState(false);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [draggingObs, setDraggingObs] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wavesRef = useRef<{ x: number; r: number }[]>([]);
  const srcXRef = useRef(80);
  const sirenRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode } | null>(null);
  const theme = useLabStageTheme();

  const soundSpeed = 340;
  const fApproaching = sourceSpeed < soundSpeed ? (soundSpeed / (soundSpeed - sourceSpeed)) * originalFreq : 9999;
  const fReceding = (soundSpeed / (soundSpeed + sourceSpeed)) * originalFreq;

  useEffect(() => {
    if (!soundOn) {
      if (sirenRef.current) {
        void sirenRef.current.ctx.close().catch(() => {});
        sirenRef.current = null;
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = originalFreq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      sirenRef.current = { ctx, osc, gain };
    } catch {
      setSoundOn(false);
    }
    return () => {
      if (sirenRef.current) {
        void sirenRef.current.ctx.close().catch(() => {});
        sirenRef.current = null;
      }
    };
  }, [soundOn, originalFreq]);

  useEffect(() => {
    let animId = 0;
    let frameCount = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const midY = height * 0.54;
          const obsX = observerXRatio * width;

          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 32, isLight);

          if (running) {
            const vPx = sourceSpeed * 0.012 * simSpeed;
            srcXRef.current += vPx;
            if (srcXRef.current > width - 30) srcXRef.current = 30;
            frameCount++;
            if (frameCount % 12 === 0) wavesRef.current.push({ x: srcXRef.current, r: 4 });
          }

          const cPx = 340 * 0.012 * simSpeed;
          for (let i = wavesRef.current.length - 1; i >= 0; i--) {
            const w = wavesRef.current[i];
            if (running) w.r += cPx;
            if (w.r > width * 0.65) {
              wavesRef.current.splice(i, 1);
            } else {
              const alpha = Math.max(0, 1 - w.r / (width * 0.65));
              // Right half (ahead of source) blue-shifted, left half red-shifted
              ctx.lineWidth = 2;
              ctx.strokeStyle = `rgba(2,132,199,${alpha * 0.85})`;
              ctx.beginPath();
              ctx.arc(w.x, midY, w.r, -Math.PI * 0.5, Math.PI * 0.5);
              ctx.stroke();
              ctx.strokeStyle = `rgba(225,29,72,${alpha * 0.72})`;
              ctx.beginPath();
              ctx.arc(w.x, midY, w.r, Math.PI * 0.5, Math.PI * 1.5);
              ctx.stroke();
            }
          }

          // Live siren pitch update relative to observer!
          if (sirenRef.current) {
            const approaching = srcXRef.current < obsX;
            const liveFreq = approaching ? Math.min(2000, fApproaching) : Math.max(120, fReceding);
            sirenRef.current.osc.frequency.setTargetAtTime(liveFreq, sirenRef.current.ctx.currentTime, 0.04);
          }

          // Detailed asphalt highway with dashed lane stripes
          const rdGrad = ctx.createLinearGradient(0, midY - 19, 0, midY + 19);
          rdGrad.addColorStop(0, isLight ? '#64748B' : '#334155');
          rdGrad.addColorStop(0.5, isLight ? '#475569' : '#1E293B');
          rdGrad.addColorStop(1, isLight ? '#334155' : '#0F172A');
          ctx.fillStyle = rdGrad;
          ctx.fillRect(0, midY - 19, width, 38);
          ctx.strokeStyle = 'rgba(255,255,255,0.52)';
          ctx.lineWidth = 2;
          ctx.setLineDash([16, 14]);
          ctx.beginPath();
          ctx.moveTo(0, midY);
          ctx.lineTo(width, midY);
          ctx.stroke();
          ctx.setLineDash([]);

          // Realistic moving Ambulance with flashing siren strobe
          const ax = srcXRef.current;
          drawContactShadow(ctx, ax, midY + 13, 28, 4.5, 0.36);
          ctx.fillStyle = '#F8FAFC';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(ax - 24, midY - 14, 48, 24, 5);
          ctx.fill();
          ctx.stroke();
          // Cab windshield
          ctx.fillStyle = '#0EA5E9';
          ctx.beginPath();
          ctx.roundRect(ax + 12, midY - 11, 10, 10, 2);
          ctx.fill();
          // Red cross emblem
          ctx.fillStyle = '#E11D48';
          ctx.fillRect(ax - 11, midY - 8, 4, 12);
          ctx.fillRect(ax - 15, midY - 4, 12, 4);
          // Flashing beacon glow
          const flashRed = Math.floor(frameCount / 10) % 2 === 0;
          ctx.fillStyle = flashRed ? 'rgba(225,29,72,0.55)' : 'rgba(56,189,248,0.55)';
          ctx.beginPath();
          ctx.arc(ax + 4, midY - 16, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = flashRed ? '#E11D48' : '#0284C7';
          ctx.fillRect(ax + 1, midY - 18, 6, 4);
          // Wheels
          for (const wx of [-13, 14]) {
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(ax + wx, midY + 10, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#CBD5E1';
            ctx.beginPath();
            ctx.arc(ax + wx, midY + 10, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Draggable Observer (listener handle)
          drawDragHandle(ctx, obsX, midY, '#10B981', draggingObs, 10);
          drawBadge(
            ctx,
            obsX,
            midY - 32,
            srcXRef.current < obsX
              ? `আসছে: ${Math.min(999, Math.round(fApproaching))} Hz`
              : `দূরে যাচ্ছে: ${Math.round(fReceding)} Hz`,
            '#10B981',
            width,
            height,
            isLight,
          );
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [sourceSpeed, originalFreq, observerXRatio, running, simSpeed, draggingObs, fApproaching, fReceding, theme]);

  return (
    <LabShell
      formula="f′ = f · v / (v ∓ v_s)"
      symbolGuide="v = 340 m/s · v_s = উৎসের বেগ · f′ = শ্রুত কম্পাঙ্ক"
      dragHint="সবুজ শ্রোতা আইকনটা রাস্তায় ডানে-বামে টেনে শোনো"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md cursor-pointer ${
            soundOn ? 'bg-emerald-500 text-[#05140C]' : 'bg-[#191F2E] text-slate-200 border border-[#2E384E]'
          }`}
        >
          {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>{soundOn ? 'সাইরেন চালু' : 'সাইরেন শোনো'}</span>
        </button>
      }
      onReset={() => {
        setSourceSpeed(55);
        setOriginalFreq(440);
        setObserverXRatio(0.78);
        setSoundOn(false);
        wavesRef.current = [];
        srcXRef.current = 60;
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingObs(true);
          }}
          onPointerMove={(e) => {
            if (!draggingObs || !canvasRef.current) return;
            const { x } = getPointerPos(canvasRef.current, e);
            setObserverXRatio(clamp(x / canvasRef.current.clientWidth, 0.12, 0.92));
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingObs(false);
          }}
          className={`w-full h-full block touch-none ${draggingObs ? 'cursor-grabbing' : 'cursor-ew-resize'}`}
          aria-label="ডপলার ক্রিয়া সিমুলেশন"
        />
      }
      metrics={[
        { label: 'মূল কম্পাঙ্ক (f)', value: `${originalFreq} Hz`, accentClass: 'text-sky-300' },
        { label: 'আসন্ন (সামনে)', value: fApproaching < 9000 ? `${fApproaching.toFixed(1)} Hz` : 'ম্যাক শক', accentClass: 'text-emerald-300' },
        { label: 'অপসৃত (পেছনে)', value: `${fReceding.toFixed(1)} Hz`, accentClass: 'text-rose-300' },
        { label: 'উৎসের বেগ (v_s)', value: `${sourceSpeed} m/s`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <LabParamControl id="dp-v" label="উৎসের বেগ (v_s)" value={sourceSpeed} min={0} max={280} step={5} unit="m/s" accent="rose" inputMin={0} inputMax={339} onChange={setSourceSpeed} />
          <LabParamControl id="dp-f" label="মূল কম্পাঙ্ক (f)" value={originalFreq} min={220} max={800} step={20} unit="Hz" accent="sky" inputMin={50} inputMax={2000} onChange={setOriginalFreq} />
        </>
      }
      boardTip="শব্দ উৎস এগিয়ে এলে সামনের তরঙ্গমুখ সংকুচিত হয় (λ কমে, f′ বাড়ে) এবং পেছনে প্রসারিত হয়।"
    />
  );
}

/* ============================================================================
   Chapter 10: Authentic PhET Gas Properties (Drag Piston + Pump + Heat/Cool!)
   ============================================================================ */
export function IdealGasLab() {
  const [tempK, setTempK] = useState(300);
  const [volumeL, setVolumeL] = useState(25);
  const [moles, setMoles] = useState(1.0);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [draggingPiston, setDraggingPiston] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chamberRef = useRef({ bottom: 340, maxH: 250 });
  const theme = useLabStageTheme();

  const particlesRef = useRef(
    Array.from({ length: 60 }, (_, i) => ({
      x: 0.1 + ((i * 37) % 80) / 100,
      y: 0.1 + ((i * 53) % 80) / 100,
      vx: Math.cos(i * 1.45),
      vy: Math.sin(i * 2.13),
    })),
  );

  const R = 8.314;
  const pressureKPa = (moles * R * tempK) / volumeL;
  const cRms = Math.sqrt((3 * R * tempK) / 0.032);
  const visibleCount = Math.round(clamp(moles * 24, 6, 60));

  useEffect(() => {
    let animId = 0;
    let flameT = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * simSpeed;
      last = now;
      if (running) flameT += 0.2 * simSpeed;

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          const chamberW = Math.min(250, width * 0.48);
          const chamberX = width * 0.2;
          const chamberBottom = height - 66;
          const maxH = height - 120;
          chamberRef.current = { bottom: chamberBottom, maxH };
          const chamberH = clamp((volumeL / 50) * maxH, 42, maxH);
          const pistonY = chamberBottom - chamberH;

          // Heavy bolted glass gas chamber
          drawContactShadow(ctx, chamberX + chamberW / 2, chamberBottom + 26, chamberW * 0.56, 9, 0.24);
          ctx.fillStyle = isLight ? 'rgba(224,242,254,0.48)' : 'rgba(15,23,42,0.56)';
          ctx.fillRect(chamberX, pistonY, chamberW, chamberH);
          drawGlassSheen(ctx, chamberX + 2, 46, chamberW - 4, chamberBottom - 48);

          ctx.strokeStyle = isLight ? '#1E293B' : '#94A3B8';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(chamberX, 44);
          ctx.lineTo(chamberX, chamberBottom);
          ctx.lineTo(chamberX + chamberW, chamberBottom);
          ctx.lineTo(chamberX + chamberW, 44);
          ctx.stroke();
          drawBolt(ctx, chamberX, 48, 3);
          drawBolt(ctx, chamberX + chamberW, 48, 3);
          drawBolt(ctx, chamberX, chamberBottom, 3.2);
          drawBolt(ctx, chamberX + chamberW, chamberBottom, 3.2);

          // Draggable machined Piston head + twin O-ring seals + rod
          const rodGrad = ctx.createLinearGradient(chamberX + chamberW / 2 - 5, 0, chamberX + chamberW / 2 + 5, 0);
          rodGrad.addColorStop(0, '#475569');
          rodGrad.addColorStop(0.45, '#F1F5F9');
          rodGrad.addColorStop(1, '#1E293B');
          ctx.fillStyle = rodGrad;
          ctx.fillRect(chamberX + chamberW / 2 - 5, 16, 10, pistonY - 16);

          const pGrad = ctx.createLinearGradient(0, pistonY - 16, 0, pistonY);
          pGrad.addColorStop(0, draggingPiston ? '#FDE68A' : '#94A3B8');
          pGrad.addColorStop(0.5, draggingPiston ? '#F59E0B' : '#475569');
          pGrad.addColorStop(1, '#0F172A');
          ctx.fillStyle = pGrad;
          ctx.fillRect(chamberX + 2, pistonY - 16, chamberW - 4, 16);
          // O-ring seals
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(chamberX + 1, pistonY - 12, 4, 3);
          ctx.fillRect(chamberX + chamberW - 5, pistonY - 12, 4, 3);
          ctx.fillRect(chamberX + 1, pistonY - 5, 4, 3);
          ctx.fillRect(chamberX + chamberW - 5, pistonY - 5, 4, 3);
          drawDragHandle(ctx, chamberX + chamberW / 2, pistonY - 8, '#F59E0B', draggingPiston, 7.5);

          // Animated glowing gas molecules
          const speedFactor = (cRms / 480) * 0.9;
          for (let i = 0; i < visibleCount; i++) {
            const p = particlesRef.current[i];
            if (running) {
              p.x += p.vx * speedFactor * dt;
              p.y += p.vy * speedFactor * dt;
              if (p.x < 0.03 || p.x > 0.97) {
                p.vx *= -1;
                p.x = clamp(p.x, 0.03, 0.97);
              }
              if (p.y < 0.04 || p.y > 0.96) {
                p.vy *= -1;
                p.y = clamp(p.y, 0.04, 0.96);
              }
            }
            const px = chamberX + 6 + p.x * (chamberW - 12);
            const py = pistonY + 6 + p.y * Math.max(18, chamberH - 12);
            const mGrad = ctx.createRadialGradient(px - 1.5, py - 1.5, 0.5, px, py, 4.6);
            if (tempK > 420) {
              mGrad.addColorStop(0, '#FECDD3');
              mGrad.addColorStop(1, '#BE123C');
            } else if (tempK < 250) {
              mGrad.addColorStop(0, '#E0F2FE');
              mGrad.addColorStop(1, '#0284C7');
            } else {
              mGrad.addColorStop(0, '#BAE6FD');
              mGrad.addColorStop(1, '#0369A1');
            }
            ctx.fillStyle = mGrad;
            ctx.beginPath();
            ctx.arc(px, py, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Realistic layered burner flames / faceted ice cubes underneath chamber
          if (tempK > 315) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(chamberX + 16, chamberBottom + 20, chamberW - 32, 6);
            for (let f = 0; f < 5; f++) {
              const fx = chamberX + 30 + f * ((chamberW - 60) / 4);
              const fh = 16 + Math.sin(flameT + f) * 5;
              // Outer orange flame
              ctx.fillStyle = 'rgba(249,115,22,0.88)';
              ctx.beginPath();
              ctx.moveTo(fx - 9, chamberBottom + 20);
              ctx.quadraticCurveTo(fx - 4, chamberBottom + 20 - fh * 0.6, fx, chamberBottom + 20 - fh);
              ctx.quadraticCurveTo(fx + 4, chamberBottom + 20 - fh * 0.6, fx + 9, chamberBottom + 20);
              ctx.closePath();
              ctx.fill();
              // Inner bright yellow/blue core
              ctx.fillStyle = '#FEF08A';
              ctx.beginPath();
              ctx.moveTo(fx - 4.5, chamberBottom + 20);
              ctx.lineTo(fx, chamberBottom + 20 - fh * 0.56);
              ctx.lineTo(fx + 4.5, chamberBottom + 20);
              ctx.closePath();
              ctx.fill();
            }
          } else if (tempK < 275) {
            for (let c = 0; c < 6; c++) {
              const ix = chamberX + 20 + c * ((chamberW - 46) / 5);
              ctx.fillStyle = 'rgba(186,230,253,0.9)';
              ctx.strokeStyle = '#38BDF8';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.roundRect(ix, chamberBottom + 6, 20, 14, 3);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,0.6)';
              ctx.fillRect(ix + 3, chamberBottom + 8, 6, 3);
            }
          }

          // Glossy brass-rimmed analog Pressure Gauge on right
          const gx = width - 92;
          const gy = 120;
          const gr = 52;
          drawContactShadow(ctx, gx, gy + 8, gr, gr * 0.25, 0.16);
          ctx.fillStyle = isLight ? '#F8FAFC' : '#0B1120';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Red high-pressure danger arc
          ctx.strokeStyle = 'rgba(225,29,72,0.72)';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(gx, gy, gr - 8, Math.PI * 1.85, Math.PI * 2.2);
          ctx.stroke();

          // Dial ticks
          ctx.strokeStyle = isLight ? '#334155' : '#94A3B8';
          ctx.lineWidth = 1.4;
          for (let t = 0; t <= 10; t++) {
            const ang = Math.PI * 0.8 + (t / 10) * Math.PI * 1.4;
            ctx.beginPath();
            ctx.moveTo(gx + Math.cos(ang) * (gr - 12), gy + Math.sin(ang) * (gr - 12));
            ctx.lineTo(gx + Math.cos(ang) * (gr - 5), gy + Math.sin(ang) * (gr - 5));
            ctx.stroke();
          }

          const pFrac = clamp(pressureKPa / 400, 0, 1);
          const needleAng = Math.PI * 0.8 + pFrac * Math.PI * 1.4;
          ctx.strokeStyle = '#E11D48';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + Math.cos(needleAng) * (gr - 10), gy + Math.sin(needleAng) * (gr - 10));
          ctx.stroke();
          drawBolt(ctx, gx, gy, 3.6);
          ctx.fillStyle = isLight ? '#0F172A' : '#F8FAFC';
          ctx.font = '700 10.5px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${pressureKPa.toFixed(0)}`, gx, gy + 26);
          ctx.font = '600 9px "IBM Plex Mono", monospace';
          ctx.fillText('kPa', gx, gy + 38);
          ctx.textAlign = 'left';
          // Subtle glass glare on pressure gauge
          const gGlare = ctx.createRadialGradient(gx - 18, gy - 18, 4, gx - 18, gy - 18, gr);
          gGlare.addColorStop(0, 'rgba(255,255,255,0.3)');
          gGlare.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = gGlare;
          ctx.beginPath();
          ctx.arc(gx, gy, gr - 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [tempK, volumeL, visibleCount, cRms, pressureKPa, running, simSpeed, draggingPiston, theme]);

  return (
    <LabShell
      formula="PV = nRT · c_rms = √(3RT / M)"
      symbolGuide="P = চাপ · V = আয়তন · T = পরম তাপমাত্রা · n = মোল সংখ্যা"
      dragHint="পিস্টনের হলুদ হাতল ধরে ওপরে-নিচে চেপে চাপ দেখো"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setTempK(300);
        setVolumeL(25);
        setMoles(1.0);
        setRunning(true);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingPiston(true);
          }}
          onPointerMove={(e) => {
            if (!draggingPiston || !canvasRef.current) return;
            const { y } = getPointerPos(canvasRef.current, e);
            const { bottom, maxH } = chamberRef.current;
            const frac = clamp((bottom - y) / maxH, 0.16, 1);
            setVolumeL(Math.round(frac * 50));
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingPiston(false);
          }}
          className={`w-full h-full block touch-none ${draggingPiston ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="আদর্শ গ্যাস ও গতিতত্ত্ব PhET সিমুলেশন"
        />
      }
      metrics={[
        { label: 'চাপ (P)', value: `${pressureKPa.toFixed(1)} kPa`, accentClass: 'text-rose-300' },
        { label: 'c_rms বেগ', value: `${cRms.toFixed(0)} m/s`, accentClass: 'text-sky-300' },
        { label: 'তাপমাত্রা (T)', value: `${tempK} K`, accentClass: 'text-amber-300' },
        { label: 'আয়তন (V)', value: `${volumeL} L`, accentClass: 'text-emerald-300' },
      ]}
      controls={
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTempK((t) => clamp(t + 40, 150, 700));
                playSoftSound(320, 0.06, 'sine', 0.04);
              }}
              className="inline-flex items-center justify-center gap-1 py-2 text-xs font-semibold rounded-lg bg-orange-500/20 border border-orange-400/60 text-orange-200 hover:bg-orange-500/30 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>তাপ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTempK((t) => clamp(t - 40, 150, 700));
                playSoftSound(520, 0.06, 'sine', 0.04);
              }}
              className="inline-flex items-center justify-center gap-1 py-2 text-xs font-semibold rounded-lg bg-sky-500/20 border border-sky-400/60 text-sky-200 hover:bg-sky-500/30 cursor-pointer"
            >
              <Snowflake className="w-3.5 h-3.5" />
              <span>ঠান্ডা</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMoles((m) => Number(clamp(m + 0.25, 0.25, 2.5).toFixed(2)));
                playSoftSound(210, 0.07, 'triangle', 0.05);
              }}
              className="py-2 text-xs font-semibold rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
            >
              + পাম্প
            </button>
          </div>
          <LabParamControl id="ig-t" label="তাপমাত্রা (T)" value={tempK} min={150} max={700} step={10} unit="K" accent="rose" inputMin={50} inputMax={2000} onChange={setTempK} />
          <LabParamControl id="ig-v" label="আয়তন (V)" value={volumeL} min={8} max={50} step={1} unit="L" accent="emerald" inputMin={1} inputMax={500} onChange={setVolumeL} />
          <LabParamControl id="ig-n" label="মোল সংখ্যা (n)" value={moles} min={0.25} max={2.5} step={0.25} unit="mol" accent="sky" inputMin={0.1} inputMax={20} onChange={setMoles} />
        </>
      }
      boardTip="আয়তন কমালে বা তাপমাত্রা বাড়ালে অণুগুলোর দেয়ালে ধাক্কার হার বেড়ে চাপ বৃদ্ধি পায়।"
    />
  );
}
