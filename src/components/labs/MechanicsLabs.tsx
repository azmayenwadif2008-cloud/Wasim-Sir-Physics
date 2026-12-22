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
  playHitChime,
  playSoftSound,
  prepareCanvas,
} from './labCanvasUtils';
import { LabParamControl, LabShell, useLabStageTheme } from './LabShell';

/* ============================================================================
   Chapter 01 Sub-Lab A: Vernier Calipers (Draggable Jaw + Zoom Loupe)
   ============================================================================ */
export function VernierCalipersLab() {
  const [trueLengthCm, setTrueLengthCm] = useState(2.36);
  const [vcCm, setVcCm] = useState<0.01 | 0.005>(0.01);
  const [zeroErrorCm, setZeroErrorCm] = useState(0);
  const [objectKind, setObjectKind] = useState<'cylinder' | 'sphere' | 'block'>('cylinder');
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geomRef = useRef({ originX: 52, pxPerCm: 76 });
  const theme = useLabStageTheme();

  const calc = useMemo(() => {
    const observed = Math.max(0.2, trueLengthCm + zeroErrorCm);
    const mainScaleCm = Math.floor(observed * 10 + 1e-6) / 10;
    const remainder = Math.max(0, observed - mainScaleCm);
    const vernierDivs = Math.round(remainder / vcCm);
    const maxDivs = vcCm === 0.01 ? 10 : 20;
    const clampedV = Math.min(maxDivs - 1, Math.max(0, vernierDivs));
    const measured = mainScaleCm + clampedV * vcCm - zeroErrorCm;
    return { observed, mainScaleCm, vernierDiv: clampedV, maxDivs, measured };
  }, [trueLengthCm, vcCm, zeroErrorCm]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 28, isLight);

    const pxPerCm = Math.min(96, (width - 104) / 6.2);
    const originX = 52;
    const beamY = height * 0.4;
    geomRef.current = { originX, pxPerCm };

    // Ambient shadow below caliper beam
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;

    // Brushed steel beam
    const steelGrad = ctx.createLinearGradient(0, beamY - 40, 0, beamY);
    steelGrad.addColorStop(0, isLight ? '#F1F5F9' : '#64748B');
    steelGrad.addColorStop(0.28, isLight ? '#E2E8F0' : '#475569');
    steelGrad.addColorStop(0.65, isLight ? '#CBD5E1' : '#334155');
    steelGrad.addColorStop(1, isLight ? '#94A3B8' : '#1E293B');
    ctx.fillStyle = steelGrad;
    ctx.strokeStyle = isLight ? '#475569' : '#64748B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(originX - 24, beamY - 40, width - originX + 10, 40, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Subtle horizontal brushed-metal lines
    ctx.save();
    ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.8;
    for (let sy = beamY - 36; sy < beamY - 4; sy += 4) {
      ctx.beginPath();
      ctx.moveTo(originX - 20, sy);
      ctx.lineTo(width - 18, sy);
      ctx.stroke();
    }
    ctx.restore();

    // Fixed left jaw
    ctx.fillStyle = steelGrad;
    ctx.strokeStyle = isLight ? '#475569' : '#64748B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(originX - 22, beamY);
    ctx.lineTo(originX, beamY);
    ctx.lineTo(originX, beamY + 106);
    ctx.lineTo(originX - 12, beamY + 86);
    ctx.lineTo(originX - 22, beamY + 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBolt(ctx, originX - 12, beamY - 12, 3);
    drawBolt(ctx, width - 28, beamY - 20, 3);

    // Main Scale graduations (cm & mm)
    ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.fillStyle = isLight ? '#0F172A' : '#F1F5F9';
    ctx.font = '600 10.5px "IBM Plex Mono", monospace';
    for (let mm = 0; mm <= 55; mm++) {
      const x = originX + (mm / 10) * pxPerCm;
      if (x > width - 22) break;
      const isCm = mm % 10 === 0;
      const isHalf = mm % 5 === 0;
      const tickH = isCm ? 17 : isHalf ? 12 : 7;
      ctx.lineWidth = isCm ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, beamY);
      ctx.lineTo(x, beamY - tickH);
      ctx.stroke();
      if (isCm) ctx.fillText(`${mm / 10}`, x - 3, beamY - 22);
    }
    ctx.fillStyle = isLight ? '#334155' : '#94A3B8';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText('cm', originX + 12, beamY - 23);

    // Measured Object (Cylinder / Sphere / Block)
    const objW = Math.max(12, trueLengthCm * pxPerCm);
    const objTop = beamY + 38;
    const objH = 54;
    if (objectKind === 'sphere') {
      const cxObj = originX + objW / 2;
      const cyObj = objTop + objH / 2;
      const rObj = Math.min(objW / 2, objH / 2 + 4);
      const sg = ctx.createRadialGradient(cxObj - rObj * 0.3, cyObj - rObj * 0.3, 2, cxObj, cyObj, rObj);
      sg.addColorStop(0, '#FDE68A');
      sg.addColorStop(0.55, '#F59E0B');
      sg.addColorStop(1, '#92400E');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cxObj, cyObj, rObj, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      const objGrad = ctx.createLinearGradient(originX, 0, originX + objW, 0);
      if (objectKind === 'cylinder') {
        objGrad.addColorStop(0, '#0284C7');
        objGrad.addColorStop(0.42, '#BAE6FD');
        objGrad.addColorStop(1, '#0369A1');
      } else {
        objGrad.addColorStop(0, '#D97706');
        objGrad.addColorStop(0.5, '#FDE68A');
        objGrad.addColorStop(1, '#B45309');
      }
      ctx.fillStyle = objGrad;
      ctx.beginPath();
      ctx.roundRect(originX, objTop, objW, objH, objectKind === 'block' ? 2 : 6);
      ctx.fill();
      ctx.strokeStyle = objectKind === 'cylinder' ? '#0C4A6E' : '#78350F';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    drawBadge(
      ctx,
      originX + objW / 2,
      objTop + objH / 2,
      `${trueLengthCm.toFixed(2)} cm`,
      isLight ? '#0F172A' : '#FDE047',
      width,
      height,
      isLight,
    );

    // Contact shadow below measured object
    drawContactShadow(ctx, originX + objW / 2, objTop + objH + 6, Math.max(18, objW * 0.56), 7, 0.24);

    // Sliding Vernier Caliper Carriage + Jaw
    const jawX = originX + calc.observed * pxPerCm;
    const vernierSpan = (calc.maxDivs === 10 ? 0.9 : 1.9) * pxPerCm;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.26)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    const carGrad = ctx.createLinearGradient(0, beamY + 1, 0, beamY + 37);
    carGrad.addColorStop(0, isLight ? '#F8FAFC' : '#334155');
    carGrad.addColorStop(0.55, isLight ? '#E2E8F0' : '#1E293B');
    carGrad.addColorStop(1, isLight ? '#CBD5E1' : '#0F172A');
    ctx.fillStyle = carGrad;
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(jawX - 4, beamY + 1, vernierSpan + 28, 36, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Knurled brass locking screw on top of beam
    const lockX = jawX + vernierSpan * 0.45;
    ctx.fillStyle = '#B45309';
    ctx.fillRect(lockX - 3, beamY - 50, 6, 10);
    const knobGrad = ctx.createLinearGradient(lockX - 9, 0, lockX + 9, 0);
    knobGrad.addColorStop(0, '#92400E');
    knobGrad.addColorStop(0.45, '#FDE68A');
    knobGrad.addColorStop(1, '#78350F');
    ctx.fillStyle = knobGrad;
    ctx.beginPath();
    ctx.roundRect(lockX - 9, beamY - 57, 18, 9, 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Sliding right jaw blade
    ctx.fillStyle = steelGrad;
    ctx.strokeStyle = isLight ? '#334155' : '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(jawX, beamY + 37);
    ctx.lineTo(jawX + 16, beamY + 37);
    ctx.lineTo(jawX + 16, beamY + 86);
    ctx.lineTo(jawX + 6, beamY + 106);
    ctx.lineTo(jawX, beamY + 106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Retaining rivets on carriage
    drawBolt(ctx, jawX + vernierSpan + 16, beamY + 19, 2.8);

    // Thumb wheel knob on bottom of vernier carriage
    drawDragHandle(ctx, jawX + vernierSpan * 0.65, beamY + 28, '#0284C7', dragging, 7);

    // Vernier divisions
    for (let i = 0; i <= calc.maxDivs; i++) {
      const vx = jawX + (i / calc.maxDivs) * vernierSpan;
      const isCoincide = i === calc.vernierDiv;
      ctx.strokeStyle = isCoincide ? '#E11D48' : isLight ? '#0F172A' : '#38BDF8';
      ctx.lineWidth = isCoincide ? 2.4 : 1;
      ctx.beginPath();
      ctx.moveTo(vx, beamY + 1);
      ctx.lineTo(vx, beamY + (i % 5 === 0 || isCoincide ? 18 : 11));
      ctx.stroke();

      if (isCoincide) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(vx, beamY - 16);
        ctx.lineTo(vx, beamY + 24);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Magnifying Zoom Loupe (shows coinciding division clearly like PhET!)
    const loupeR = Math.min(52, height * 0.16);
    const loupeX = width - loupeR - 22;
    const loupeY = height - loupeR - 20;

    ctx.save();
    ctx.beginPath();
    ctx.arc(loupeX, loupeY, loupeR, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? '#FFFFFF' : '#0B1120';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#E11D48';
    ctx.stroke();
    ctx.clip();

    const loupeMidY = loupeY;
    ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(loupeX - loupeR, loupeMidY);
    ctx.lineTo(loupeX + loupeR, loupeMidY);
    ctx.stroke();

    // Magnified ticks centered around coinciding vernier mark
    const zoomStep = 14;
    for (let k = -3; k <= 3; k++) {
      const tx = loupeX + k * zoomStep;
      const isCenter = k === 0;
      ctx.strokeStyle = isCenter ? '#E11D48' : isLight ? '#334155' : '#94A3B8';
      ctx.lineWidth = isCenter ? 2.5 : 1.3;
      // Main scale tick above
      ctx.beginPath();
      ctx.moveTo(tx + (isCenter ? 0 : k * 1.4), loupeMidY);
      ctx.lineTo(tx + (isCenter ? 0 : k * 1.4), loupeMidY - (isCenter ? 22 : 14));
      ctx.stroke();
      // Vernier tick below
      ctx.beginPath();
      ctx.moveTo(tx, loupeMidY);
      ctx.lineTo(tx, loupeMidY + (isCenter ? 22 : 14));
      ctx.stroke();
    }
    ctx.fillStyle = '#E11D48';
    ctx.font = '700 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`V = ${calc.vernierDiv}`, loupeX, loupeY + 38);
    ctx.fillStyle = isLight ? '#334155' : '#CBD5E1';
    ctx.font = '600 9px "IBM Plex Mono", monospace';
    ctx.fillText('জুম লেন্স', loupeX, loupeY - 32);
    ctx.textAlign = 'left';
    // Curved lens glare
    const lensGlare = ctx.createRadialGradient(
      loupeX - loupeR * 0.35,
      loupeY - loupeR * 0.35,
      4,
      loupeX - loupeR * 0.35,
      loupeY - loupeR * 0.35,
      loupeR * 0.95,
    );
    lensGlare.addColorStop(0, 'rgba(255,255,255,0.42)');
    lensGlare.addColorStop(0.55, 'rgba(255,255,255,0.08)');
    lensGlare.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lensGlare;
    ctx.fillRect(loupeX - loupeR, loupeY - loupeR, loupeR * 2, loupeR * 2);
    ctx.restore();
    // Outer metallic bezel ring
    ctx.save();
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.28)' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(loupeX, loupeY, loupeR + 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    drawBadge(
      ctx,
      Math.min(width - 170, 128),
      height - 20,
      `পাঠ = ${calc.mainScaleCm.toFixed(1)} + (${calc.vernierDiv}×${vcCm}) - (${zeroErrorCm.toFixed(2)}) = ${calc.measured.toFixed(3)} cm`,
      '#0284C7',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [trueLengthCm, vcCm, zeroErrorCm, calc, objectKind, dragging, theme]);

  const updateFromPointer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x } = getPointerPos(canvas, ev);
    const rawCm = (x - geomRef.current.originX) / geomRef.current.pxPerCm;
    const next = Math.round(clamp(rawCm - zeroErrorCm, 0.4, 4.6) * 100) / 100;
    setTrueLengthCm(next);
  };

  return (
    <LabShell
      formula="L = M + V × VC − (±e)"
      symbolGuide="M = প্রধান স্কেল · V = সমপাতন · VC = ভার্নিয়ার ধ্রুবক"
      dragHint="নীল চোয়ালটা হাত দিয়ে ডানে-বামে টেনে মাপো"
      onReset={() => {
        setTrueLengthCm(2.36);
        setVcCm(0.01);
        setZeroErrorCm(0);
        setObjectKind('cylinder');
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            updateFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging) updateFromPointer(e);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ew-resize'}`}
          aria-label="ভার্নিয়ার ক্যালিপার্স সিমুলেশন"
        />
      }
      metrics={[
        { label: 'প্রধান স্কেল (M)', value: `${calc.mainScaleCm.toFixed(1)} cm`, accentClass: 'text-sky-300' },
        { label: 'ভার্নিয়ার সমপাতন (V)', value: `${calc.vernierDiv} দাগ`, accentClass: 'text-rose-300' },
        { label: 'পর্যবেক্ষিত পাঠ', value: `${calc.observed.toFixed(3)} cm`, accentClass: 'text-amber-300' },
        { label: 'প্রকৃত দৈর্ঘ্য (L)', value: `${calc.measured.toFixed(3)} cm`, accentClass: 'text-emerald-300' },
      ]}
      controls={
        <>
          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">বস্তুর ধরন</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'cylinder', label: 'সিলিন্ডার' },
                  { id: 'sphere', label: 'গোলক' },
                  { id: 'block', label: 'ব্লক' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setObjectKind(item.id)}
                  className={`px-2 py-2 text-xs rounded-lg border cursor-pointer transition-colors ${
                    objectKind === item.id
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#0B0F19] border-[#2E384E] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <LabParamControl
            id="v-len"
            label="বস্তুর দৈর্ঘ্য (d)"
            value={Number(trueLengthCm.toFixed(2))}
            min={0.4}
            max={4.6}
            step={0.01}
            unit="cm"
            inputMin={0.1}
            inputMax={12}
            onChange={setTrueLengthCm}
          />
          <div>
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <span className="font-medium text-slate-200">ভার্নিয়ার ধ্রুবক (VC)</span>
              <span className="font-mono text-sky-300 tabular-nums">{vcCm} cm</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {([0.01, 0.005] as const).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setVcCm(val)}
                  className={`px-2.5 py-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                    vcCm === val
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                  }`}
                >
                  {val === 0.01 ? '0.01 cm (১০)' : '0.005 cm (২০)'}
                </button>
              ))}
            </div>
          </div>
          <LabParamControl
            id="v-err"
            label="যান্ত্রিক ত্রুটি (e)"
            value={Number(zeroErrorCm.toFixed(2))}
            min={-0.03}
            max={0.03}
            step={0.01}
            unit="cm"
            accent="rose"
            inputMin={-0.2}
            inputMax={0.2}
            onChange={setZeroErrorCm}
          />
        </>
      }
      boardTip="ধনাত্মক যান্ত্রিক ত্রুটি থাকলে মূল পাঠ থেকে বিয়োগ ও ঋণাত্মক ত্রুটি থাকলে যোগ করতে হয়।"
    />
  );
}

/* ============================================================================
   Chapter 01 Sub-Lab B: Screw Gauge (Micrometer) — Draggable Thimble
   ============================================================================ */
export function ScrewGaugeLab() {
  const [wireDiaMm, setWireDiaMm] = useState(1.45);
  const [pitchMm, setPitchMm] = useState(1.0);
  const [circularDivs, setCircularDivs] = useState(100);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ startY: number; startDia: number } | null>(null);
  const theme = useLabStageTheme();

  const leastCount = pitchMm / circularDivs;
  const mainScaleMm = Math.floor(wireDiaMm / pitchMm) * pitchMm;
  const circularReading = Math.round((wireDiaMm - mainScaleMm) / leastCount);
  const measuredDia = mainScaleMm + circularReading * leastCount;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const frame = prepareCanvas(canvas);
    if (!frame) return;
    const { ctx, width, height } = frame;
    const isLight = theme === 'light';

    drawLabBackdrop(ctx, width, height, theme, 'lab');
    drawGrid(ctx, width, height, 26, isLight);

    const cx = width * 0.36;
    const cy = height * 0.48;

    // Ground contact shadow beneath micrometer
    drawContactShadow(ctx, cx + 40, cy + Math.min(88, height * 0.28) + 22, 165, 11, 0.22);

    // Metallic enameled U-Frame with cast shadow
    const uRadius = Math.min(88, height * 0.28);
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
    const uGrad = ctx.createLinearGradient(cx - 140, cy - uRadius, cx - 140, cy + uRadius);
    uGrad.addColorStop(0, '#475569');
    uGrad.addColorStop(0.42, '#1E3A5F');
    uGrad.addColorStop(0.72, '#0F172A');
    uGrad.addColorStop(1, '#334155');
    ctx.strokeStyle = uGrad;
    ctx.lineWidth = 24;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 52, cy, uRadius, Math.PI * 0.48, Math.PI * 1.52);
    ctx.stroke();
    ctx.restore();

    // Inner chrome rim highlight on U-frame
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 52, cy, uRadius - 9, Math.PI * 0.56, Math.PI * 1.44);
    ctx.stroke();

    // Brass capacity badge on U-frame belly
    drawBolt(ctx, cx - 52 - uRadius * 0.96, cy, 3.2);

    // Fixed Anvil
    const anvilGrad = ctx.createLinearGradient(cx - 52, cy - 11, cx - 52, cy + 11);
    anvilGrad.addColorStop(0, '#F8FAFC');
    anvilGrad.addColorStop(0.5, '#94A3B8');
    anvilGrad.addColorStop(1, '#334155');
    ctx.fillStyle = anvilGrad;
    ctx.strokeStyle = isLight ? '#334155' : '#E2E8F0';
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 52, cy - 11, 18, 22);
    ctx.strokeRect(cx - 52, cy - 11, 18, 22);

    // Copper Wire specimen
    const wirePx = clamp(wireDiaMm * 15, 6, 72);
    const wireGrad = ctx.createLinearGradient(cx - 34, 0, cx - 34 + wirePx, 0);
    wireGrad.addColorStop(0, '#B45309');
    wireGrad.addColorStop(0.45, '#FDE68A');
    wireGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = wireGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 34, cy - 34, wirePx, 68, 4);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Spindle
    const spindleX = cx - 34 + wirePx;
    const sleeveX = cx + 46;
    ctx.fillStyle = isLight ? '#94A3B8' : '#64748B';
    ctx.fillRect(spindleX, cy - 10, Math.max(10, sleeveX - spindleX), 20);

    // Sleeve / Main Scale Barrel
    const sleeveGrad = ctx.createLinearGradient(sleeveX, cy - 22, sleeveX, cy + 22);
    sleeveGrad.addColorStop(0, isLight ? '#E2E8F0' : '#475569');
    sleeveGrad.addColorStop(0.5, isLight ? '#F8FAFC' : '#1E293B');
    sleeveGrad.addColorStop(1, isLight ? '#94A3B8' : '#0F172A');
    ctx.fillStyle = sleeveGrad;
    ctx.fillRect(sleeveX, cy - 22, 108, 44);
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(sleeveX, cy - 22, 108, 44);

    // Datum reference line
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sleeveX, cy);
    ctx.lineTo(sleeveX + 106, cy);
    ctx.stroke();

    // Linear mm graduations
    ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
    ctx.fillStyle = isLight ? '#0F172A' : '#CBD5E1';
    ctx.font = '600 9.5px "IBM Plex Mono", monospace';
    for (let mm = 0; mm <= 8; mm++) {
      const mx = sleeveX + 10 + mm * 11;
      ctx.beginPath();
      ctx.moveTo(mx, cy);
      ctx.lineTo(mx, cy - (mm % 2 === 0 ? 12 : 7));
      ctx.stroke();
      if (mm % 2 === 0) ctx.fillText(`${mm}`, mx - 3, cy - 15);
    }

    // Rotating Thimble barrel
    const thimbleX = sleeveX + 10 + Math.min(72, wireDiaMm * 11);
    const thimbleGrad = ctx.createLinearGradient(thimbleX, cy - 34, thimbleX, cy + 34);
    thimbleGrad.addColorStop(0, isLight ? '#64748B' : '#334155');
    thimbleGrad.addColorStop(0.35, isLight ? '#F8FAFC' : '#CBD5E1');
    thimbleGrad.addColorStop(0.75, isLight ? '#475569' : '#1E293B');
    thimbleGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = thimbleGrad;
    ctx.beginPath();
    ctx.roundRect(thimbleX, cy - 34, 82, 68, 5);
    ctx.fill();
    ctx.strokeStyle = dragging ? '#F59E0B' : '#0284C7';
    ctx.lineWidth = dragging ? 2.6 : 1.8;
    ctx.stroke();

    // Circular scale ticks
    for (let i = -6; i <= 6; i++) {
      const divVal = (circularReading + i + circularDivs) % circularDivs;
      const ty = cy + i * 5;
      if (ty < cy - 30 || ty > cy + 30) continue;
      const isDatum = i === 0;
      ctx.strokeStyle = isDatum ? '#E11D48' : '#0F172A';
      ctx.lineWidth = isDatum ? 2.2 : 1;
      ctx.beginPath();
      ctx.moveTo(thimbleX, ty);
      ctx.lineTo(thimbleX + (isDatum ? 18 : divVal % 5 === 0 ? 12 : 7), ty);
      ctx.stroke();
      if (isDatum || Math.abs(i) === 5) {
        ctx.fillStyle = isDatum ? '#E11D48' : '#0F172A';
        ctx.font = isDatum ? '700 10.5px "IBM Plex Mono", monospace' : '600 8.5px "IBM Plex Mono", monospace';
        ctx.fillText(`${divVal}`, thimbleX + 22, ty + 3.5);
      }
    }

    // Subtle knurled grip pattern on rear of thimble
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 1;
    for (let kx = thimbleX + 46; kx < thimbleX + 78; kx += 5) {
      ctx.beginPath();
      ctx.moveTo(kx, cy - 30);
      ctx.lineTo(kx, cy + 30);
      ctx.stroke();
    }

    // Metallic ratchet knob with knurling
    const ratGrad = ctx.createLinearGradient(thimbleX + 82, cy - 16, thimbleX + 82, cy + 16);
    ratGrad.addColorStop(0, '#94A3B8');
    ratGrad.addColorStop(0.35, '#F1F5F9');
    ratGrad.addColorStop(0.75, '#475569');
    ratGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = ratGrad;
    ctx.beginPath();
    ctx.roundRect(thimbleX + 82, cy - 16, 26, 32, 3);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawGlassSheen(ctx, sleeveX + 2, cy - 21, 104, 42);
    drawDragHandle(ctx, thimbleX + 58, cy, '#F59E0B', dragging, 7);

    drawBadge(
      ctx,
      width / 2,
      height - 22,
      `LC = ${leastCount.toFixed(3)} mm · d = ${mainScaleMm.toFixed(1)} + (${circularReading} × ${leastCount.toFixed(3)}) = ${measuredDia.toFixed(3)} mm`,
      '#0284C7',
      width,
      height,
      isLight,
    );
    ctx.restore();
  }, [wireDiaMm, pitchMm, circularDivs, leastCount, mainScaleMm, circularReading, measuredDia, dragging, theme]);

  return (
    <LabShell
      formula="d = M + C × LC  (LC = Pitch / ভাগসংখ্যা)"
      symbolGuide="M = রৈখিক স্কেল · C = বৃত্তাকার স্কেল · LC = লঘিষ্ঠ ধ্রুবক"
      dragHint="থিম্বলটা ধরে ওপরে-নিচে ঘুরিয়ে তারের ব্যাস মাপো"
      onReset={() => {
        setWireDiaMm(1.45);
        setPitchMm(1.0);
        setCircularDivs(100);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = { startY: e.clientY, startDia: wireDiaMm };
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const dy = dragRef.current.startY - e.clientY;
            const next = Math.round(clamp(dragRef.current.startDia + dy * 0.015, 0.25, 4.0) * 100) / 100;
            setWireDiaMm(next);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            dragRef.current = null;
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="স্ক্রু-গজ মাইক্রোমিটার সিমুলেশন"
        />
      }
      metrics={[
        { label: 'রৈখিক স্কেল (M)', value: `${mainScaleMm.toFixed(1)} mm`, accentClass: 'text-sky-300' },
        { label: 'বৃত্তাকার পাঠ (C)', value: `${circularReading} ভাগ`, accentClass: 'text-rose-300' },
        { label: 'লঘিষ্ঠ ধ্রুবক (LC)', value: `${leastCount.toFixed(3)} mm`, accentClass: 'text-emerald-300' },
        { label: 'তারের ব্যাস (d)', value: `${measuredDia.toFixed(3)} mm`, accentClass: 'text-amber-300' },
      ]}
      controls={
        <>
          <LabParamControl
            id="sg-dia"
            label="তারের প্রকৃত ব্যাস"
            value={Number(wireDiaMm.toFixed(2))}
            min={0.25}
            max={4.0}
            step={0.01}
            unit="mm"
            inputMin={0.05}
            inputMax={10}
            onChange={setWireDiaMm}
          />
          <div>
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <span className="font-medium text-slate-200">স্ক্রুর পিচ (Pitch)</span>
              <span className="font-mono text-sky-300 tabular-nums">{pitchMm} mm</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: '1.0 mm পিচ', p: 1.0 },
                { label: '0.5 mm পিচ', p: 0.5 },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setPitchMm(item.p)}
                  className={`px-3 py-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                    pitchMm === item.p
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                      : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <span className="font-medium text-slate-200">বৃত্তাকার স্কেলের ভাগ</span>
              <span className="font-mono text-amber-300 tabular-nums">{circularDivs}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[50, 100].map((divs) => (
                <button
                  key={divs}
                  type="button"
                  onClick={() => setCircularDivs(divs)}
                  className={`px-2.5 py-2 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                    circularDivs === divs
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-semibold'
                      : 'bg-[#0B0F19] border-[#2E384E] text-slate-300'
                  }`}
                >
                  {divs} ভাগ ({(pitchMm / divs).toFixed(3)})
                </button>
              ))}
            </div>
          </div>
        </>
      }
      boardTip="স্ক্রু একবার পূর্ণ ঘুরালে রৈখিক স্কেল বরাবর যেটুকু সরে তা-ই হলো পিচ (Pitch)।"
    />
  );
}

/* ============================================================================
   Chapter 02 Sub-Lab A: River-Boat Vector Crossing (Draggable Boat Vector Tip!)
   ============================================================================ */
export function VectorRiverLab() {
  const [riverCurrent, setRiverCurrent] = useState(4);
  const [boatSpeed, setBoatSpeed] = useState(8);
  const [angleDeg, setAngleDeg] = useState(120);
  const [riverWidth, setRiverWidth] = useState(400);
  const [showComponents, setShowComponents] = useState(true);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [draggingVec, setDraggingVec] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simTimeRef = useRef(0);
  const boatPosRef = useRef({ x: 0, y: 0, scale: 8 });
  const theme = useLabStageTheme();

  const metrics = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const vxRes = riverCurrent + boatSpeed * Math.cos(rad);
    const vyRes = Math.max(0.4, boatSpeed * Math.sin(rad));
    const resultant = Math.hypot(vxRes, vyRes);
    const crossTime = riverWidth / vyRes;
    const drift = vxRes * crossTime;
    const minDistPossible = boatSpeed > riverCurrent;
    const minDistAngle = minDistPossible
      ? (Math.acos(-riverCurrent / boatSpeed) * 180) / Math.PI
      : 120;
    return { rad, vxRes, vyRes, resultant, crossTime, drift, minDistPossible, minDistAngle };
  }, [riverCurrent, boatSpeed, angleDeg, riverWidth]);

  useEffect(() => {
    simTimeRef.current = 0;
  }, [riverCurrent, boatSpeed, angleDeg, riverWidth]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;

      if (running && !draggingVec) {
        simTimeRef.current += dt * 7;
        if (simTimeRef.current >= metrics.crossTime) {
          simTimeRef.current = 0;
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const topBankY = 46;
          const botBankY = height - 46;
          const riverPxH = botBankY - topBankY;
          const startX = width * 0.42;

          // Lush riverbanks with sandy shore edges
          const bankGradTop = ctx.createLinearGradient(0, 0, 0, topBankY);
          bankGradTop.addColorStop(0, isLight ? '#65A30D' : '#052E16');
          bankGradTop.addColorStop(0.82, isLight ? '#A3E635' : '#14532D');
          bankGradTop.addColorStop(1, isLight ? '#FDE68A' : '#334155');
          ctx.fillStyle = bankGradTop;
          ctx.fillRect(0, 0, width, topBankY);

          const bankGradBot = ctx.createLinearGradient(0, botBankY, 0, height);
          bankGradBot.addColorStop(0, isLight ? '#FDE68A' : '#334155');
          bankGradBot.addColorStop(0.22, isLight ? '#A3E635' : '#14532D');
          bankGradBot.addColorStop(1, isLight ? '#65A30D' : '#052E16');
          ctx.fillStyle = bankGradBot;
          ctx.fillRect(0, botBankY, width, height - botBankY);

          // Tiny shoreline bushes/trees on both banks
          for (let tx = 26; tx < width; tx += 92) {
            ctx.fillStyle = isLight ? 'rgba(21,128,61,0.55)' : 'rgba(16,185,129,0.22)';
            ctx.beginPath();
            ctx.arc(tx, 16, 10, 0, Math.PI * 2);
            ctx.arc(tx + 10, 18, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(tx + 24, height - 14, 9, 0, Math.PI * 2);
            ctx.arc(tx + 34, height - 16, 6.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Deep-to-shallow river water gradient
          const waterGrad = ctx.createLinearGradient(0, topBankY, 0, botBankY);
          if (isLight) {
            waterGrad.addColorStop(0, '#7DD3FC');
            waterGrad.addColorStop(0.22, '#0EA5E9');
            waterGrad.addColorStop(0.55, '#0284C7');
            waterGrad.addColorStop(0.84, '#0EA5E9');
            waterGrad.addColorStop(1, '#7DD3FC');
          } else {
            waterGrad.addColorStop(0, '#0C4A6E');
            waterGrad.addColorStop(0.5, '#075985');
            waterGrad.addColorStop(1, '#082F49');
          }
          ctx.fillStyle = waterGrad;
          ctx.fillRect(0, topBankY, width, riverPxH);

          // Flowing water streamlines & shimmering wave ripples
          ctx.strokeStyle = isLight ? 'rgba(255,255,255,0.48)' : 'rgba(125,211,252,0.28)';
          ctx.lineWidth = 1.4;
          const shift = (simTimeRef.current * riverCurrent * 10) % 72;
          for (let row = 1; row <= 5; row++) {
            const y = topBankY + (riverPxH / 6) * row;
            const rowShift = (shift + row * 19) % 72;
            for (let x = -40 + rowShift; x < width + 40; x += 72) {
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.quadraticCurveTo(x + 12, y - 3, x + 26, y);
              ctx.stroke();
              if (row % 2 === 1) {
                ctx.beginPath();
                ctx.moveTo(x + 26, y);
                ctx.lineTo(x + 20, y - 3.5);
                ctx.moveTo(x + 26, y);
                ctx.lineTo(x + 20, y + 3.5);
                ctx.stroke();
              }
            }
          }

          // Wooden launch jetty at startX
          ctx.fillStyle = '#78350F';
          ctx.fillRect(startX - 18, botBankY - 10, 36, 16);
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 1;
          for (let px = startX - 14; px <= startX + 14; px += 7) {
            ctx.beginPath();
            ctx.moveTo(px, botBankY - 10);
            ctx.lineTo(px, botBankY + 6);
            ctx.stroke();
          }

          // Vertical shortest-path reference line
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.35)' : 'rgba(255,255,255,0.28)';
          ctx.beginPath();
          ctx.moveTo(startX, botBankY);
          ctx.lineTo(startX, topBankY);
          ctx.stroke();
          ctx.restore();

          // Landing flag straight across
          ctx.fillStyle = '#059669';
          ctx.fillRect(startX - 1, topBankY - 22, 2.5, 22);
          ctx.beginPath();
          ctx.moveTo(startX + 1, topBankY - 22);
          ctx.lineTo(startX + 16, topBankY - 16);
          ctx.lineTo(startX + 1, topBankY - 10);
          ctx.closePath();
          ctx.fill();

          const scalePxPerM = riverPxH / riverWidth;
          const targetX = startX + metrics.drift * scalePxPerM;

          // Predicted dashed resultant path
          ctx.save();
          ctx.setLineDash([6, 5]);
          ctx.strokeStyle = '#059669';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(startX, botBankY);
          ctx.lineTo(targetX, topBankY);
          ctx.stroke();
          ctx.restore();

          // Landing marker X
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.arc(clamp(targetX, 14, width - 14), topBankY, 5, 0, Math.PI * 2);
          ctx.fill();

          // Boat coordinates
          const progress = Math.min(1, simTimeRef.current / metrics.crossTime);
          const boatX = startX + (targetX - startX) * progress;
          const boatY = botBankY - riverPxH * progress;
          const vecScale = Math.min(8.5, Math.max(5.5, width / 110));
          boatPosRef.current = { x: boatX, y: boatY, scale: vecScale };

          // Draw boat with realistic foamy V-wake & wooden hull shading
          ctx.save();
          ctx.translate(boatX, boatY);
          ctx.rotate(-metrics.rad);
          // V-shaped water wake
          const wakeGrad = ctx.createLinearGradient(-16, 0, -56, 0);
          wakeGrad.addColorStop(0, 'rgba(255,255,255,0.68)');
          wakeGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = wakeGrad;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(-14, -7);
          ctx.lineTo(-52, -19);
          ctx.moveTo(-14, 7);
          ctx.lineTo(-52, 19);
          ctx.stroke();
          // Soft drop shadow on water
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.beginPath();
          ctx.ellipse(0, 3, 21, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          // Wooden outer hull
          const hullGrad = ctx.createLinearGradient(0, -10, 0, 10);
          hullGrad.addColorStop(0, '#FEF3C7');
          hullGrad.addColorStop(0.5, '#FFFFFF');
          hullGrad.addColorStop(1, '#CBD5E1');
          ctx.fillStyle = hullGrad;
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.quadraticCurveTo(10, 10, -16, 9);
          ctx.lineTo(-18, -9);
          ctx.quadraticCurveTo(10, -10, 22, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Wooden seats & crimson cabin roof
          ctx.fillStyle = '#B45309';
          ctx.fillRect(-13, -6.5, 4, 13);
          ctx.fillRect(6, -6, 3.5, 12);
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.roundRect(-7, -5.5, 11, 11, 2);
          ctx.fill();
          ctx.fillStyle = '#FDA4AF';
          ctx.fillRect(-5, -4, 4, 8);
          ctx.restore();

          // Vectors u (river), v (boat), R (resultant)
          const uDx = riverCurrent * vecScale;
          const vDx = boatSpeed * Math.cos(metrics.rad) * vecScale;
          const vDy = -boatSpeed * Math.sin(metrics.rad) * vecScale;
          const rDx = metrics.vxRes * vecScale;
          const rDy = -metrics.vyRes * vecScale;

          if (showComponents) {
            ctx.save();
            ctx.setLineDash([4, 3]);
            ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.4)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(boatX + vDx, boatY + vDy);
            ctx.lineTo(boatX + rDx, boatY + rDy);
            ctx.lineTo(boatX + uDx, boatY);
            ctx.stroke();
            ctx.restore();
          }

          drawArrow(ctx, boatX, boatY, boatX + uDx, boatY, '#0284C7', 2.8);
          drawArrow(ctx, boatX, boatY, boatX + vDx, boatY + vDy, '#E11D48', 2.8);
          drawArrow(ctx, boatX, boatY, boatX + rDx, boatY + rDy, '#16A34A', 3.2);

          // Draggable handle on tip of Boat velocity vector v!
          drawDragHandle(ctx, boatX + vDx, boatY + vDy, '#E11D48', draggingVec, 7.5);

          drawBadge(ctx, boatX + uDx * 0.6, boatY + 20, `u=${riverCurrent}`, '#0284C7', width, height, isLight);
          drawBadge(ctx, boatX + vDx, boatY + vDy - 18, `v=${boatSpeed} (${angleDeg}°)`, '#E11D48', width, height, isLight);
          drawBadge(ctx, boatX + rDx + 24, boatY + rDy, `R=${metrics.resultant.toFixed(1)}`, '#16A34A', width, height, isLight);

          drawBadge(ctx, 74, topBankY - 22, `দূরত্ব = ${riverWidth} m`, isLight ? '#0F172A' : '#E2E8F0', width, height, isLight);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [riverCurrent, boatSpeed, angleDeg, riverWidth, running, speed, showComponents, draggingVec, metrics, theme]);

  const steerFromPointer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerPos(canvas, ev);
    const { x: bx, y: by, scale } = boatPosRef.current;
    const dx = x - bx;
    const dy = by - y;
    const nextSpeed = clamp(Math.round((Math.hypot(dx, dy) / scale) * 2) / 2, 2, 15);
    const rawDeg = (Math.atan2(Math.max(4, dy), dx) * 180) / Math.PI;
    setBoatSpeed(nextSpeed);
    setAngleDeg(Math.round(clamp(rawDeg, 20, 160)));
  };

  return (
    <LabShell
      formula="R = √(u² + v² + 2uv cosα) · t = d / (v sinα)"
      symbolGuide="u = স্রোত · v = নৌকা · R = লব্ধি"
      dragHint="লাল তীরের মাথা টেনে নৌকার বেগ ও কোণ ঘোরাও"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        simTimeRef.current = (simTimeRef.current + 1.5) % metrics.crossTime;
      }}
      onReset={() => {
        setRiverCurrent(4);
        setBoatSpeed(8);
        setAngleDeg(120);
        setRiverWidth(400);
        simTimeRef.current = 0;
        setRunning(true);
        setSpeed(1);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDraggingVec(true);
            steerFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (draggingVec) steerFromPointer(e);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDraggingVec(false);
          }}
          className={`w-full h-full block touch-none ${draggingVec ? 'cursor-grabbing' : 'cursor-pointer'}`}
          aria-label="নদী-নৌকা ভেক্টর সিমুলেশন"
        />
      }
      metrics={[
        { label: 'লব্ধি বেগ (R)', value: `${metrics.resultant.toFixed(2)} m/s`, accentClass: 'text-emerald-300' },
        { label: 'পারাপারের সময় (t)', value: `${metrics.crossTime.toFixed(1)} s`, accentClass: 'text-sky-300' },
        { label: 'পার্শ্ব সরণ (Drift)', value: `${Math.abs(metrics.drift).toFixed(1)} m`, accentClass: 'text-rose-300' },
        {
          label: 'সোজাসুজি পারাপার',
          value: Math.abs(metrics.drift) < 5 ? 'হ্যাঁ (০ m)' : metrics.minDistPossible ? `${metrics.minDistAngle.toFixed(1)}° তে` : 'অসম্ভব',
          accentClass: 'text-amber-300',
        },
      ]}
      controls={
        <>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAngleDeg(90)}
              className="px-2.5 py-2 text-xs font-semibold rounded-lg border border-sky-400/50 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 cursor-pointer"
            >
              ন্যূনতম সময় (90°)
            </button>
            <button
              type="button"
              disabled={!metrics.minDistPossible}
              onClick={() => setAngleDeg(Number(metrics.minDistAngle.toFixed(1)))}
              className="px-2.5 py-2 text-xs font-semibold rounded-lg border border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40 cursor-pointer"
            >
              সোজাসুজি দূরত্ব
            </button>
          </div>
          <label className="flex items-center justify-between text-xs text-slate-200 cursor-pointer select-none">
            <span>সামান্তরিক ডট-রেখা দেখাও</span>
            <input
              type="checkbox"
              checked={showComponents}
              onChange={(e) => setShowComponents(e.target.checked)}
              className="accent-sky-400 w-4 h-4"
            />
          </label>
          <LabParamControl id="r-d" label="নদীর প্রস্থ (d)" value={riverWidth} min={100} max={1000} step={25} unit="m" accent="sky" inputMin={10} inputMax={5000} onChange={setRiverWidth} />
          <LabParamControl id="r-u" label="স্রোতের বেগ (u)" value={riverCurrent} min={0} max={10} step={0.5} unit="m/s" inputMin={0} inputMax={30} onChange={setRiverCurrent} />
          <LabParamControl id="r-v" label="নৌকার বেগ (v)" value={boatSpeed} min={2} max={15} step={0.5} unit="m/s" inputMin={0.5} inputMax={50} onChange={setBoatSpeed} />
          <LabParamControl id="r-a" label="রওনা কোণ (α)" value={angleDeg} min={20} max={160} step={0.5} unit="°" accent="rose" inputMin={5} inputMax={175} onChange={setAngleDeg} />
        </>
      }
      boardTip="সোজাসুজি নদী পার হতে হলে cos α = -u/v এবং ন্যূনতম সময়ে পার হতে α = 90° হতে হবে।"
    />
  );
}

/* ============================================================================
   Chapter 02 Sub-Lab B: Rain & Umbrella (Draggable Umbrella Canopy!)
   ============================================================================ */
export function VectorRainLab() {
  const [rainSpeed, setRainSpeed] = useState(12);
  const [manSpeed, setManSpeed] = useState(7);
  const [autoAngle, setAutoAngle] = useState(false);
  const [manualTiltDeg, setManualTiltDeg] = useState(18);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pivotRef = useRef({ x: 240, y: 190 });
  const theme = useLabStageTheme();

  const rainDropsRef = useRef(
    Array.from({ length: 130 }, () => ({
      x: Math.random() * 820,
      y: Math.random() * 440,
      depth: 0.35 + Math.random() * 0.65,
      len: 12 + Math.random() * 12,
    })),
  );
  const splashesRef = useRef<{ x: number; y: number; vx: number; vy: number; life: number }[]>([]);

  const optRad = Math.atan2(manSpeed, rainSpeed);
  const optDeg = (optRad * 180) / Math.PI;
  const activeDeg = autoAngle ? optDeg : manualTiltDeg;
  const activeRad = (activeDeg * Math.PI) / 180;
  const relSpeed = Math.hypot(rainSpeed, manSpeed);
  const diffDeg = Math.abs(activeDeg - optDeg);
  const shieldPct = Math.max(0, Math.min(100, Math.round(100 - diffDeg * 3.1)));

  useEffect(() => {
    let animId = 0;
    let walkPhase = 0;
    let roadOffset = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const groundY = height - 54;
          const manX = width * 0.38;
          const torsoY = groundY - 48;
          const handX = manX + 12;
          const handY = torsoY - 8;
          pivotRef.current = { x: handX, y: handY };

          if (running) {
            walkPhase += manSpeed * 0.032 * speed;
            roadOffset = (roadOffset + manSpeed * 1.6 * speed) % 64;
          }

          drawLabBackdrop(ctx, width, height, theme, 'sky');
          // Misty distant hills & dark drifting storm clouds
          drawRollingHills(ctx, width, groundY, isLight);
          drawSoftCloud(ctx, ((width * 0.2 - roadOffset * 0.3 + width) % (width + 120)) - 60, 34, 1.35, 0.72, isLight);
          drawSoftCloud(ctx, ((width * 0.62 - roadOffset * 0.2 + width) % (width + 120)) - 60, 26, 1.6, 0.64, isLight);
          drawSoftCloud(ctx, ((width * 0.88 - roadOffset * 0.35 + width) % (width + 120)) - 60, 42, 1.25, 0.68, isLight);

          // Wet asphalt road with depth gradient
          const roadGrad = ctx.createLinearGradient(0, groundY, 0, height);
          roadGrad.addColorStop(0, isLight ? '#64748B' : '#1E293B');
          roadGrad.addColorStop(0.3, isLight ? '#475569' : '#0F172A');
          roadGrad.addColorStop(1, isLight ? '#334155' : '#020617');
          ctx.fillStyle = roadGrad;
          ctx.fillRect(0, groundY, width, height - groundY);
          // Curb edge
          ctx.fillStyle = isLight ? '#CBD5E1' : '#334155';
          ctx.fillRect(0, groundY - 3, width, 4);

          // Shimmering wet puddle reflection beneath runner
          ctx.fillStyle = isLight ? 'rgba(186,230,253,0.28)' : 'rgba(56,189,248,0.16)';
          ctx.beginPath();
          ctx.ellipse(manX, groundY + 9, 44, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(255,255,255,0.58)';
          ctx.lineWidth = 3;
          ctx.setLineDash([22, 24]);
          ctx.beginPath();
          ctx.moveTo(-roadOffset, groundY + 26);
          ctx.lineTo(width + 40, groundY + 26);
          ctx.stroke();
          ctx.setLineDash([]);

          // Rain relative velocity direction
          const dropAngle = Math.atan2(-manSpeed, rainSpeed);
          const dxN = Math.sin(dropAngle);
          const dyN = Math.cos(dropAngle);
          const cosA = Math.cos(activeRad);
          const sinA = Math.sin(activeRad);

          for (const drop of rainDropsRef.current) {
            if (running) {
              drop.y += rainSpeed * drop.depth * 0.72 * speed;
              drop.x -= manSpeed * drop.depth * 0.72 * speed;
              if (drop.y > groundY) {
                if (Math.random() < 0.25) {
                  splashesRef.current.push({
                    x: drop.x,
                    y: groundY,
                    vx: (Math.random() - 0.5) * 3,
                    vy: -Math.random() * 2.5 - 1,
                    life: 1,
                  });
                }
                drop.y = -12;
                drop.x = Math.random() * (width + 180) - 40;
              }
              if (drop.x < -30) drop.x = width + 30;
              if (drop.x > width + 30) drop.x = -30;
            }

            const rx = drop.x - handX;
            const ry = drop.y - handY;
            const lx = rx * cosA + ry * sinA;
            const ly = -rx * sinA + ry * cosA;
            const blocked = Math.hypot(lx, ly + 46) <= 44 && ly <= -40;
            const hitsBody =
              !blocked &&
              shieldPct < 92 &&
              Math.abs(drop.x - manX) < 13 &&
              drop.y > torsoY - 26 &&
              drop.y < groundY;

            if (!blocked) {
              ctx.strokeStyle = hitsBody
                ? 'rgba(225, 29, 72, 0.85)'
                : isLight
                  ? `rgba(2, 132, 199, ${0.28 + drop.depth * 0.45})`
                  : `rgba(125, 211, 252, ${0.25 + drop.depth * 0.55})`;
              ctx.lineWidth = drop.depth * 1.6;
              ctx.beginPath();
              ctx.moveTo(drop.x, drop.y);
              ctx.lineTo(drop.x + dxN * drop.len, drop.y + dyN * drop.len);
              ctx.stroke();
            } else if (running && Math.random() < 0.16) {
              splashesRef.current.push({
                x: drop.x,
                y: drop.y,
                vx: (Math.random() - 0.5) * 3.5,
                vy: -Math.random() * 2.5,
                life: 0.75,
              });
            }
          }

          // Splashes
          ctx.fillStyle = isLight ? '#0284C7' : '#38BDF8';
          for (let i = splashesRef.current.length - 1; i >= 0; i--) {
            const s = splashesRef.current[i];
            if (running) {
              s.x += s.vx;
              s.y += s.vy;
              s.vy += 0.2;
              s.life -= 0.045;
            }
            if (s.life <= 0) {
              splashesRef.current.splice(i, 1);
            } else {
              ctx.beginPath();
              ctx.arc(s.x, s.y, 1.8 * s.life, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Ground contact shadow under runner
          drawContactShadow(ctx, manX, groundY + 2, 22, 5.5, 0.34);

          // Runner with shaded jacket, shoes & backpack
          const leg = Math.sin(walkPhase);
          ctx.strokeStyle = isLight ? '#1E293B' : '#CBD5E1';
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(manX, torsoY + 14);
          ctx.lineTo(manX - leg * 14, groundY - 18);
          ctx.lineTo(manX - leg * 14 - 5, groundY - 2);
          ctx.moveTo(manX, torsoY + 14);
          ctx.lineTo(manX + leg * 14, groundY - 18);
          ctx.lineTo(manX + leg * 14 + 5, groundY - 2);
          ctx.stroke();
          // Running shoes
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.ellipse(manX - leg * 14 - 2, groundY - 1, 6, 3, 0, 0, Math.PI * 2);
          ctx.ellipse(manX + leg * 14 + 8, groundY - 1, 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();

          // Backpack
          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.roundRect(manX - 15, torsoY - 10, 8, 22, 3);
          ctx.fill();

          // Shaded raincoat jacket
          const jGrad = ctx.createLinearGradient(manX - 9, torsoY - 12, manX + 9, torsoY + 16);
          jGrad.addColorStop(0, '#38BDF8');
          jGrad.addColorStop(0.5, '#0284C7');
          jGrad.addColorStop(1, '#0369A1');
          ctx.fillStyle = jGrad;
          ctx.beginPath();
          ctx.roundRect(manX - 9, torsoY - 12, 18, 28, 5);
          ctx.fill();
          ctx.fillStyle = '#FDBA74';
          ctx.beginPath();
          ctx.arc(manX, torsoY - 21, 8.5, 0, Math.PI * 2);
          ctx.fill();
          // Hair & eye
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(manX - 1, torsoY - 23, 8.5, Math.PI * 0.9, Math.PI * 2.05);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(manX + 4.5, torsoY - 20.5, 1.3, 0, Math.PI * 2);
          ctx.fill();

          // Arm to umbrella handle
          ctx.strokeStyle = '#0369A1';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(manX + 3, torsoY - 4);
          ctx.lineTo(handX, handY);
          ctx.stroke();

          // Rotated Umbrella Canopy with ribs & specular highlight
          ctx.save();
          ctx.translate(handX, handY);
          ctx.rotate(activeRad);
          // Wooden J-handle
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(0, 10);
          ctx.lineTo(0, 2);
          ctx.arc(-3.5, 10, 3.5, 0, Math.PI, false);
          ctx.stroke();
          // Metallic shaft
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(0, 2);
          ctx.lineTo(0, -48);
          ctx.stroke();

          const canopyGrad = ctx.createRadialGradient(-10, -64, 4, 0, -46, 48);
          canopyGrad.addColorStop(0, '#FBCFE8');
          canopyGrad.addColorStop(0.28, '#F472B6');
          canopyGrad.addColorStop(0.7, '#DB2777');
          canopyGrad.addColorStop(1, '#831843');
          ctx.fillStyle = canopyGrad;
          ctx.beginPath();
          ctx.arc(0, -46, 45, Math.PI, 0, false);
          ctx.quadraticCurveTo(22, -52, 0, -46);
          ctx.quadraticCurveTo(-22, -52, -45, -46);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Rib seams
          ctx.strokeStyle = 'rgba(131,24,67,0.5)';
          ctx.lineWidth = 1.2;
          for (const rx of [-18, 0, 18]) {
            ctx.beginPath();
            ctx.moveTo(0, -90);
            ctx.quadraticCurveTo(rx * 1.15, -68, rx * 1.15, -48);
            ctx.stroke();
          }

          drawDragHandle(ctx, 0, -90, '#F59E0B', dragging, 7);
          ctx.restore();

          // Vector Triangle HUD on right
          const hx = width - 178;
          const hy = 22;
          ctx.fillStyle = isLight ? 'rgba(255,255,255,0.9)' : 'rgba(11,16,27,0.88)';
          ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.2)' : 'rgba(148,163,184,0.25)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(hx, hy, 160, 126, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0';
          ctx.font = '700 10.5px "IBM Plex Mono", monospace';
          ctx.fillText('আপেক্ষিক বেগ ত্রিভুজ', hx + 12, hy + 18);

          const ox = hx + 34;
          const oy = hy + 32;
          const vrLen = 58;
          const vmLen = clamp((manSpeed / Math.max(1, rainSpeed)) * vrLen, 22, 86);
          drawArrow(ctx, ox, oy, ox, oy + vrLen, '#0284C7', 2.4, 7);
          drawArrow(ctx, ox, oy + vrLen, ox + vmLen, oy + vrLen, '#E11D48', 2.4, 7);
          drawArrow(ctx, ox, oy, ox + vmLen, oy + vrLen, '#16A34A', 2.6, 8);

          ctx.fillStyle = '#0284C7';
          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          ctx.fillText('v_r', ox - 20, oy + vrLen / 2);
          ctx.fillStyle = '#E11D48';
          ctx.fillText('-v_m', ox + vmLen / 2 - 12, oy + vrLen + 14);
          ctx.fillStyle = '#16A34A';
          ctx.fillText(`θ=${optDeg.toFixed(1)}°`, ox + vmLen * 0.45, oy + 20);

          drawBadge(
            ctx,
            manX,
            height - 20,
            shieldPct >= 92 ? `✓ সুরক্ষিত (${shieldPct}%)` : `ভিজছে (${shieldPct}%)`,
            shieldPct >= 92 ? '#16A34A' : '#E11D48',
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
  }, [rainSpeed, manSpeed, activeRad, optDeg, shieldPct, running, speed, dragging, theme]);

  const tiltFromPointer = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerPos(canvas, ev);
    const dx = x - pivotRef.current.x;
    const dy = pivotRef.current.y - y;
    const deg = (Math.atan2(dx, Math.max(12, dy)) * 180) / Math.PI;
    setAutoAngle(false);
    setManualTiltDeg(Math.round(clamp(deg, -20, 75)));
  };

  return (
    <LabShell
      formula="tan θ = v_man / v_rain · v_rel = √(v_r² + v_m²)"
      symbolGuide="v_r = বৃষ্টির বেগ · v_m = ব্যক্তির বেগ · θ = ছাতার কোণ"
      dragHint="ছাতার ওপরের গোল হ্যান্ডেল ধরে কোণ ঠিক করো"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setRainSpeed(12);
        setManSpeed(7);
        setAutoAngle(false);
        setManualTiltDeg(18);
        setRunning(true);
        setSpeed(1);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            tiltFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging) tiltFromPointer(e);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
          aria-label="বৃষ্টি ও ছাতার আপেক্ষিক বেগ সিমুলেশন"
        />
      }
      metrics={[
        { label: 'সঠিক কোণ (θ)', value: `${optDeg.toFixed(1)}°`, accentClass: 'text-emerald-300' },
        { label: 'বর্তমান ছাতা', value: `${activeDeg.toFixed(1)}°`, accentClass: 'text-amber-300' },
        { label: 'আপেক্ষিক বেগ', value: `${relSpeed.toFixed(1)} m/s`, accentClass: 'text-sky-300' },
        { label: 'সুরক্ষা হার', value: `${shieldPct}%`, accentClass: shieldPct >= 92 ? 'text-emerald-300' : 'text-rose-300' },
      ]}
      controls={
        <>
          <button
            type="button"
            onClick={() => {
              setAutoAngle(true);
              setManualTiltDeg(Number(optDeg.toFixed(1)));
            }}
            className="w-full py-2 text-xs font-semibold rounded-lg bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
          >
            সঠিক কোণে ছাতা বসাও ({optDeg.toFixed(1)}°)
          </button>
          <LabParamControl id="rn-v" label="বৃষ্টির বেগ (v_r)" value={rainSpeed} min={4} max={25} step={1} unit="m/s" accent="sky" inputMin={1} inputMax={50} onChange={setRainSpeed} />
          <LabParamControl id="rn-m" label="ব্যক্তির বেগ (v_m)" value={manSpeed} min={0} max={20} step={0.5} unit="m/s" accent="rose" inputMin={0} inputMax={40} onChange={setManSpeed} />
          <LabParamControl
            id="rn-th"
            label="ছাতার কোণ (θ)"
            value={Number(activeDeg.toFixed(1))}
            min={-20}
            max={75}
            step={1}
            unit="°"
            inputMin={-30}
            inputMax={85}
            onChange={(val) => {
              setAutoAngle(false);
              setManualTiltDeg(val);
            }}
          />
        </>
      }
      boardTip="বৃষ্টি থেকে বাঁচতে হলে উল্লম্বের সাথে θ = tan⁻¹(v_m / v_r) কোণে সামনের দিকে ছাতা ধরতে হয়।"
    />
  );
}

/* ============================================================================
   Chapter 03 Sub-Lab A: PhET Cannon Projectile Lab (Aim + Target + Air Drag!)
   ============================================================================ */
export function ProjectileLabCanvas({ initialPreset }: { initialPreset?: 'default' | 'neymar' }) {
  const [velocity, setVelocity] = useState(initialPreset === 'neymar' ? 35 : 30);
  const [angleDeg, setAngleDeg] = useState(initialPreset === 'neymar' ? 30 : 45);
  const [gravity, setGravity] = useState(9.8);
  const [launchHeight, setLaunchHeight] = useState(0);
  const [airDrag, setAirDrag] = useState(false);
  const [targetDistM, setTargetDistM] = useState(65);
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [hitMessage, setHitMessage] = useState('');
  const [dragMode, setDragMode] = useState<'none' | 'aim' | 'target'>('none');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ x: 0, y: 0, vx: 0, vy: 0, t: 0, landed: false, scored: false });
  const activeTrailRef = useRef<{ x: number; y: number }[]>([]);
  const ghostTrailsRef = useRef<{ x: number; y: number }[][]>([]);
  const confettiRef = useRef<{ x: number; y: number; vx: number; vy: number; color: string; life: number }[]>([]);
  const scaleRef = useRef({ padL: 52, groundY: 320, ppm: 4, originY: 320 });
  const theme = useLabStageTheme();

  useEffect(() => {
    if (initialPreset === 'neymar') {
      setVelocity(35);
      setAngleDeg(30);
      setGravity(9.8);
      setLaunchHeight(0);
      setAirDrag(false);
      setTargetDistM(108);
      fireShot(35, 30, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPreset]);

  const analytic = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const vx0 = velocity * Math.cos(rad);
    const vy0 = velocity * Math.sin(rad);
    const tFlight = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * gravity * launchHeight))) / gravity;
    const maxH = launchHeight + (vy0 * vy0) / (2 * gravity);
    const range = vx0 * tFlight;
    return { rad, vx0, vy0, tFlight, maxH, range };
  }, [velocity, angleDeg, gravity, launchHeight]);

  const fireShot = (v = velocity, a = angleDeg, h = launchHeight, saveGhost = true) => {
    if (saveGhost && activeTrailRef.current.length > 4) {
      ghostTrailsRef.current = [...ghostTrailsRef.current.slice(-3), [...activeTrailRef.current]];
    }
    const rad = (a * Math.PI) / 180;
    stateRef.current = {
      x: 0,
      y: h,
      vx: v * Math.cos(rad),
      vy: v * Math.sin(rad),
      t: 0,
      landed: false,
      scored: false,
    };
    activeTrailRef.current = [{ x: 0, y: h }];
    setHitMessage('');
    setRunning(true);
    playSoftSound(240, 0.08, 'sawtooth', 0.06);
  };

  useEffect(() => {
    fireShot(velocity, angleDeg, launchHeight, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [velocity, angleDeg, gravity, launchHeight, airDrag]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const stepPhysics = (dt: number) => {
      const s = stateRef.current;
      if (s.landed) return;
      const sub = 6;
      const h = dt / sub;
      const k = airDrag ? 0.015 : 0;
      for (let i = 0; i < sub; i++) {
        const sp = Math.hypot(s.vx, s.vy);
        const ax = -k * sp * s.vx;
        const ay = -gravity - k * sp * s.vy;
        s.vx += ax * h;
        s.vy += ay * h;
        s.x += s.vx * h;
        s.y += s.vy * h;
        s.t += h;
        if (s.y <= 0 && s.vy < 0) {
          s.y = 0;
          s.landed = true;
          const err = Math.abs(s.x - targetDistM);
          if (err <= 4.5 && !s.scored) {
            s.scored = true;
            setHitMessage('লক্ষ্যভেদ! চমৎকার নিশানা!');
            playHitChime();
            const colors = ['#F59E0B', '#E11D48', '#10B981', '#0EA5E9'];
            for (let c = 0; c < 28; c++) {
              confettiRef.current.push({
                x: s.x,
                y: 0.5,
                vx: (Math.random() - 0.5) * 18,
                vy: Math.random() * 14 + 4,
                color: colors[c % colors.length],
                life: 1,
              });
            }
          }
          break;
        }
      }
      activeTrailRef.current.push({ x: s.x, y: Math.max(0, s.y) });
    };

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * speed;
      last = now;

      if (running && dragMode !== 'aim') {
        stepPhysics(dt * 1.1);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const padL = 52;
          const padR = 30;
          const padT = 34;
          const padB = 46;
          const plotW = width - padL - padR;
          const plotH = height - padT - padB;
          const groundY = padT + plotH;

          const worldMaxX = Math.max(120, targetDistM + 20, analytic.range + 16);
          const worldMaxY = Math.max(45, analytic.maxH + 14);
          const ppm = Math.min(plotW / worldMaxX, plotH / worldMaxY);
          const toX = (mx: number) => padL + mx * ppm;
          const toY = (my: number) => groundY - my * ppm;

          scaleRef.current = { padL, groundY, ppm, originY: toY(launchHeight) };

          drawLabBackdrop(ctx, width, height, theme, 'sky');
          // Soft PhET clouds & distant rolling hills
          const cloudDrift = (now * 0.008) % (width + 160);
          drawSoftCloud(ctx, ((cloudDrift + 80) % (width + 160)) - 80, 48, 1.05, 0.85, isLight);
          drawSoftCloud(ctx, ((cloudDrift * 0.65 + width * 0.55) % (width + 160)) - 80, 78, 1.35, 0.78, isLight);
          drawSoftCloud(ctx, ((cloudDrift * 0.45 + width * 0.25) % (width + 160)) - 80, 32, 0.85, 0.72, isLight);
          drawRollingHills(ctx, width, groundY, isLight);
          drawGrid(ctx, width, height, 38, isLight);

          // Layered grass & soil cross-section
          const grassGrad = ctx.createLinearGradient(0, groundY, 0, groundY + 10);
          grassGrad.addColorStop(0, isLight ? '#65A30D' : '#166534');
          grassGrad.addColorStop(1, isLight ? '#3F6212' : '#052E16');
          ctx.fillStyle = grassGrad;
          ctx.fillRect(0, groundY, width, 9);
          const soilGrad = ctx.createLinearGradient(0, groundY + 9, 0, height);
          soilGrad.addColorStop(0, isLight ? '#92400E' : '#1F2937');
          soilGrad.addColorStop(1, isLight ? '#451A03' : '#0B1120');
          ctx.fillStyle = soilGrad;
          ctx.fillRect(0, groundY + 9, width, height - groundY - 9);

          // Axis ticks
          ctx.fillStyle = isLight ? '#334155' : '#94A3B8';
          ctx.font = '600 9.5px "IBM Plex Mono", monospace';
          for (let mx = 0; mx <= worldMaxX; mx += 20) {
            const px = toX(mx);
            if (px > width - 16) break;
            ctx.fillText(`${mx}m`, px - 8, groundY + 20);
          }

          // Height pedestal
          if (launchHeight > 0.2) {
            ctx.fillStyle = isLight ? '#64748B' : '#334155';
            ctx.fillRect(padL - 18, toY(launchHeight), 36, groundY - toY(launchHeight));
          }

          // Draggable Bullseye Target
          const tx = toX(targetDistM);
          ctx.save();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(tx, groundY + 1, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.ellipse(tx, groundY + 1, 13, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(tx, groundY + 1, 7, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#DC2626';
          ctx.beginPath();
          ctx.ellipse(tx, groundY + 1, 3, 1.2, 0, 0, Math.PI * 2);
          ctx.fill();
          drawDragHandle(ctx, tx, groundY + 18, '#DC2626', dragMode === 'target', 5.5);
          ctx.restore();

          // Ghost trails (previous shots for comparison!)
          ctx.strokeStyle = isLight ? 'rgba(100,116,139,0.45)' : 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ghostTrailsRef.current.forEach((trail) => {
            ctx.beginPath();
            trail.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
              else ctx.lineTo(toX(pt.x), toY(pt.y));
            });
            ctx.stroke();
          });
          ctx.setLineDash([]);

          // Active trajectory curve
          const active = activeTrailRef.current;
          if (active.length > 1) {
            ctx.strokeStyle = '#E11D48';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            active.forEach((pt, idx) => {
              if (idx === 0) ctx.moveTo(toX(pt.x), toY(pt.y));
              else ctx.lineTo(toX(pt.x), toY(pt.y));
            });
            ctx.stroke();
          }

          // PhET Cast-Iron Cannon + Muzzle Flash & Smoke Puffs
          const cx = toX(0);
          const cy = toY(launchHeight);
          const s = stateRef.current;

          // Ground contact shadow beneath cannon
          drawContactShadow(ctx, cx, groundY + 2, 28, 6, 0.34);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-analytic.rad);
          const barrelLen = 36 + (velocity / 50) * 18;
          // Cast-iron tapered barrel
          const bGrad = ctx.createLinearGradient(0, -11, 0, 11);
          bGrad.addColorStop(0, '#64748B');
          bGrad.addColorStop(0.28, '#E2E8F0');
          bGrad.addColorStop(0.55, '#475569');
          bGrad.addColorStop(1, '#0F172A');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.moveTo(-10, -11.5);
          ctx.lineTo(barrelLen, -8);
          ctx.lineTo(barrelLen, 8);
          ctx.lineTo(-10, 11.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          // Brass reinforcement bands
          ctx.fillStyle = '#D97706';
          ctx.fillRect(barrelLen - 6, -9, 5, 18);
          ctx.fillRect(8, -11, 4, 22);
          // Breech knob
          ctx.beginPath();
          ctx.arc(-13, 0, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Muzzle flash & smoke puff right after launch
          if (s.t < 0.28 && !s.landed) {
            const p = s.t / 0.28;
            ctx.fillStyle = `rgba(251, 191, 36, ${Math.max(0, 1 - p * 1.4)})`;
            ctx.beginPath();
            ctx.arc(barrelLen + 8, 0, 14 * (1 - p * 0.5), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, (1 - p) * 0.72)})`;
            ctx.beginPath();
            ctx.arc(barrelLen + 14 + p * 22, -p * 8, 8 + p * 16, 0, Math.PI * 2);
            ctx.arc(barrelLen + 6 + p * 16, p * 5, 6 + p * 12, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Spoked wooden cannon wheel hub
          ctx.save();
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.arc(cx, cy + 5, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 1.6;
          for (let sp = 0; sp < 4; sp++) {
            const a = (sp * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * 11, cy + 5 + Math.sin(a) * 11);
            ctx.lineTo(cx - Math.cos(a) * 11, cy + 5 - Math.sin(a) * 11);
            ctx.stroke();
          }
          drawBolt(ctx, cx, cy + 5, 3.8);
          ctx.restore();

          // Aim drag handle at barrel tip
          const tipLen = 34 + (velocity / 50) * 18;
          drawDragHandle(
            ctx,
            cx + Math.cos(analytic.rad) * tipLen,
            cy - Math.sin(analytic.rad) * tipLen,
            '#F59E0B',
            dragMode === 'aim',
            6.5,
          );

          // Cannonball + live velocity vectors (reuse state s)
          const bx = toX(s.x);
          const by = toY(Math.max(0, s.y));
          // Ground shadow under flying ball
          drawContactShadow(ctx, bx, groundY + 1, clamp(10 - s.y * 0.12, 4, 11), 3, clamp(0.32 - s.y * 0.005, 0.08, 0.32));
          if (showVectors && !s.landed) {
            const vScale = 1.4;
            drawArrow(ctx, bx, by, bx + s.vx * vScale, by, '#0284C7', 2.2, 7);
            drawArrow(ctx, bx, by, bx, by - s.vy * vScale, '#16A34A', 2.2, 7);
            drawArrow(ctx, bx, by, bx + s.vx * vScale, by - s.vy * vScale, '#F59E0B', 2.4, 8);
          }

          const ballGrad = ctx.createRadialGradient(bx - 3, by - 3, 1, bx, by, 8.5);
          ballGrad.addColorStop(0, '#94A3B8');
          ballGrad.addColorStop(0.38, '#334155');
          ballGrad.addColorStop(1, '#020617');
          ctx.fillStyle = ballGrad;
          ctx.beginPath();
          ctx.arc(bx, by, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(bx - 2.6, by - 2.6, 2, 0, Math.PI * 2);
          ctx.fill();

          // Confetti on target hit
          for (let i = confettiRef.current.length - 1; i >= 0; i--) {
            const p = confettiRef.current[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy -= 22 * dt;
            p.life -= 0.025;
            if (p.life <= 0) confettiRef.current.splice(i, 1);
            else {
              ctx.fillStyle = p.color;
              ctx.globalAlpha = Math.max(0, p.life);
              ctx.fillRect(toX(p.x), toY(Math.max(0, p.y)), 5, 5);
              ctx.globalAlpha = 1;
            }
          }

          // Mini Energy Bars (top-right)
          const totalE = 0.5 * velocity * velocity + gravity * launchHeight;
          const ek = 0.5 * (s.vx * s.vx + s.vy * s.vy);
          const ep = gravity * Math.max(0, s.y);
          drawEnergyBars(
            ctx,
            width - 96,
            14,
            82,
            108,
            [
              { label: 'Ek', fraction: ek / Math.max(1, totalE), color: '#10B981' },
              { label: 'Ep', fraction: ep / Math.max(1, totalE), color: '#0284C7' },
            ],
            isLight,
            'শক্তি',
          );

          if (hitMessage) {
            drawBadge(ctx, width / 2, 28, `★ ${hitMessage}`, '#16A34A', width, height, isLight);
          }

          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [running, speed, velocity, angleDeg, gravity, launchHeight, airDrag, targetDistM, showVectors, dragMode, analytic, hitMessage, theme]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerPos(canvas, e);
    const { padL, groundY, ppm, originY } = scaleRef.current;
    const tx = padL + targetDistM * ppm;
    if (Math.hypot(x - tx, y - groundY) < 28) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragMode('target');
      return;
    }
    if (Math.hypot(x - padL, y - originY) < 95) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragMode('aim');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragMode === 'none') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { x, y } = getPointerPos(canvas, e);
    const { padL, ppm, originY } = scaleRef.current;
    if (dragMode === 'target') {
      setTargetDistM(Math.round(clamp((x - padL) / ppm, 12, 160)));
    } else if (dragMode === 'aim') {
      const dx = Math.max(8, x - padL);
      const dy = Math.max(2, originY - y);
      const deg = Math.round(clamp((Math.atan2(dy, dx) * 180) / Math.PI, 5, 85));
      const vel = Math.round(clamp(Math.hypot(dx, dy) * 0.48, 10, 50));
      setAngleDeg(deg);
      setVelocity(vel);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragMode('none');
  };

  return (
    <LabShell
      formula="R = v₀²sin2θ / g · H = v₀²sin²θ / 2g"
      symbolGuide="v₀ = আদিবেগ · θ = নিক্ষেপণ কোণ · H = সর্বোচ্চ উচ্চতা"
      dragHint="কামানের নল টেনে নিশানা করো বা লাল টার্গেট সরাও"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onStep={() => {
        setRunning(false);
        const s = stateRef.current;
        if (!s.landed) {
          s.x += s.vx * 0.08;
          s.y = Math.max(0, s.y + s.vy * 0.08);
          s.vy -= gravity * 0.08;
          s.t += 0.08;
          activeTrailRef.current.push({ x: s.x, y: s.y });
        }
      }}
      onReset={() => {
        ghostTrailsRef.current = [];
        setVelocity(30);
        setAngleDeg(45);
        setGravity(9.8);
        setLaunchHeight(0);
        setAirDrag(false);
        setTargetDistM(65);
        fireShot(30, 45, 0, false);
      }}
      extraHeaderAction={
        <button
          type="button"
          onClick={() => fireShot()}
          className="px-2.5 py-1.5 text-[11px] font-bold rounded-md bg-rose-500 hover:bg-rose-400 text-white cursor-pointer whitespace-nowrap"
        >
          নিক্ষেপ করো
        </button>
      }
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`w-full h-full block touch-none ${dragMode !== 'none' ? 'cursor-grabbing' : 'cursor-crosshair'}`}
          aria-label="প্রাসের গতি PhET সিমুলেশন"
        />
      }
      metrics={[
        { label: 'পাল্লা (Range)', value: `${analytic.range.toFixed(1)} m`, accentClass: 'text-rose-300' },
        { label: 'সর্বোচ্চ উচ্চতা (H)', value: `${analytic.maxH.toFixed(1)} m`, accentClass: 'text-sky-300' },
        { label: 'উড্ডয়নকাল (T)', value: `${analytic.tFlight.toFixed(2)} s`, accentClass: 'text-amber-300' },
        { label: 'টার্গেট দূরত্ব', value: `${targetDistM} m`, accentClass: 'text-emerald-300' },
      ]}
      controls={
        <>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
              <input type="checkbox" checked={airDrag} onChange={(e) => setAirDrag(e.target.checked)} className="accent-rose-400 w-4 h-4" />
              <span>বাতাসের বাধা</span>
            </label>
            <label className="inline-flex items-center gap-2 text-slate-200 cursor-pointer">
              <input type="checkbox" checked={showVectors} onChange={(e) => setShowVectors(e.target.checked)} className="accent-sky-400 w-4 h-4" />
              <span>বেগ ভেক্টর</span>
            </label>
          </div>
          <LabParamControl id="pr-v" label="আদিবেগ (v₀)" value={velocity} min={10} max={50} step={1} unit="m/s" inputMin={2} inputMax={120} onChange={setVelocity} />
          <LabParamControl id="pr-a" label="নিক্ষেপণ কোণ (θ)" value={angleDeg} min={5} max={85} step={1} unit="°" accent="rose" inputMin={1} inputMax={89} onChange={setAngleDeg} />
          <LabParamControl id="pr-h" label="উচ্চতা (h₀)" value={launchHeight} min={0} max={25} step={1} unit="m" accent="emerald" inputMin={0} inputMax={80} onChange={setLaunchHeight} />
          <LabParamControl id="pr-g" label="অভিকর্ষজ ত্বরণ (g)" value={gravity} min={1.6} max={20} step={0.1} unit="m/s²" accent="sky" inputMin={0.5} inputMax={50} onChange={setGravity} />
        </>
      }
      boardTip="সমান উচ্চতায় সর্বোচ্চ পাল্লা পাওয়া যায় ৪৫° কোণে; পূরক কোণে (যেমন ৩০° ও ৬০°) পাল্লা সমান হয়।"
    />
  );
}

/* ============================================================================
   Chapter 03 Sub-Lab B: Circular Motion (Drag Radius + Cut-the-String!)
   ============================================================================ */
export function CircularMotionLab() {
  const [speedVal, setSpeedVal] = useState(14);
  const [radius, setRadius] = useState(6);
  const [massKg, setMassKg] = useState(2);
  const [released, setReleased] = useState(false);
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const thetaRef = useRef(0);
  const freeRef = useRef({ x: 0, y: 0, vx: 0, vy: 0 });
  const centerRef = useRef({ cx: 240, cy: 200, pxPerM: 18 });
  const theme = useLabStageTheme();

  const ac = (speedVal * speedVal) / radius;
  const fc = massKg * ac;
  const period = (2 * Math.PI * radius) / speedVal;

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * simSpeed;
      last = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          const cx = width / 2;
          const cy = height / 2;
          const pxPerM = Math.min(width, height) * 0.036;
          centerRef.current = { cx, cy, pxPerM };

          drawLabBackdrop(ctx, width, height, theme, 'lab');
          drawGrid(ctx, width, height, 30, isLight);

          const rPx = clamp(radius * pxPerM, 36, Math.min(width, height) * 0.42);
          if (running && !dragging) {
            if (!released) {
              thetaRef.current = (thetaRef.current + dt * (speedVal / radius)) % (Math.PI * 2);
            } else {
              freeRef.current.x += freeRef.current.vx * dt;
              freeRef.current.y += freeRef.current.vy * dt;
            }
          }

          // Soft wooden lab surface disc glow behind circular orbit
          const discGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, rPx + 26);
          if (isLight) {
            discGrad.addColorStop(0, 'rgba(224,242,254,0.62)');
            discGrad.addColorStop(0.85, 'rgba(226,232,240,0.42)');
            discGrad.addColorStop(1, 'rgba(148,163,184,0)');
          } else {
            discGrad.addColorStop(0, 'rgba(14,116,144,0.28)');
            discGrad.addColorStop(0.85, 'rgba(30,41,59,0.28)');
            discGrad.addColorStop(1, 'rgba(15,23,42,0)');
          }
          ctx.fillStyle = discGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, rPx + 26, 0, Math.PI * 2);
          ctx.fill();

          // Track circle
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = isLight ? 'rgba(2,132,199,0.52)' : 'rgba(56,189,248,0.48)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Trailing motion arc
          if (!released) {
            ctx.strokeStyle = 'rgba(2,132,199,0.34)';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(cx, cy, rPx, thetaRef.current - 0.55, thetaRef.current);
            ctx.stroke();
          }

          // Center machined brass pivot housing
          drawContactShadow(ctx, cx, cy + 4, 14, 5, 0.28);
          const hubGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 11);
          hubGrad.addColorStop(0, '#FDE68A');
          hubGrad.addColorStop(0.55, '#D97706');
          hubGrad.addColorStop(1, '#78350F');
          ctx.fillStyle = hubGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          drawBolt(ctx, cx, cy, 3.2);

          const th = thetaRef.current;
          const px = released ? freeRef.current.x : cx + rPx * Math.cos(th);
          const py = released ? freeRef.current.y : cy + rPx * Math.sin(th);

          if (!released) {
            // Taut string
            ctx.strokeStyle = isLight ? '#334155' : '#CBD5E1';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(px, py);
            ctx.stroke();

            // Tangential velocity vector v
            const vxDir = -Math.sin(th);
            const vyDir = Math.cos(th);
            const vLen = clamp(speedVal * 3.2, 24, 78);
            drawArrow(ctx, px, py, px + vxDir * vLen, py + vyDir * vLen, '#16A34A', 2.6, 8);
            drawBadge(ctx, px + vxDir * (vLen + 14), py + vyDir * (vLen + 14), `v=${speedVal}`, '#16A34A', width, height, isLight);

            // Centripetal acceleration vector ac
            const aLen = clamp(ac * 1.2, 22, rPx * 0.7);
            drawArrow(ctx, px, py, px - Math.cos(th) * aLen, py - Math.sin(th) * aLen, '#E11D48', 2.8, 8);
            drawBadge(ctx, px - Math.cos(th) * (aLen * 0.55), py - Math.sin(th) * (aLen * 0.55) - 16, `a_c=${ac.toFixed(1)}`, '#E11D48', width, height, isLight);
          } else {
            // Free inertial straight-line path
            const ang = Math.atan2(freeRef.current.vy, freeRef.current.vx);
            drawArrow(ctx, px, py, px + Math.cos(ang) * 48, py + Math.sin(ang) * 48, '#16A34A', 2.6, 8);
            drawBadge(ctx, width / 2, 26, 'সুতা কাটা! স্পর্শক বরাবর সরলরেখায় চলছে', '#E11D48', width, height, isLight);
          }

          drawDragHandle(ctx, px, py, '#0284C7', dragging, 11);
          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [speedVal, radius, massKg, released, running, simSpeed, dragging, ac, theme]);

  const cutString = () => {
    const { cx, cy, pxPerM } = centerRef.current;
    const rPx = radius * pxPerM;
    const th = thetaRef.current;
    const vPx = speedVal * pxPerM;
    freeRef.current = {
      x: cx + rPx * Math.cos(th),
      y: cy + rPx * Math.sin(th),
      vx: -Math.sin(th) * vPx,
      vy: Math.cos(th) * vPx,
    };
    setReleased(true);
    playSoftSound(180, 0.09, 'square', 0.06);
  };

  return (
    <LabShell
      formula="a_c = v² / r · F_c = mv² / r"
      symbolGuide="v = দ্রুতি · r = ব্যাসার্ধ · F_c = কেন্দ্রমুখী বল"
      dragHint="নীল গোলকটা টেনে ব্যাসার্ধ বড়-ছোট করো"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <button
          type="button"
          onClick={() => (released ? setReleased(false) : cutString())}
          className={`px-2.5 py-1.5 text-[11px] font-bold rounded-md cursor-pointer whitespace-nowrap ${
            released ? 'bg-sky-500 text-white' : 'bg-rose-500 text-white hover:bg-rose-400'
          }`}
        >
          {released ? 'সুতা জোড়া দাও' : 'সুতা কেটে দাও'}
        </button>
      }
      onReset={() => {
        setSpeedVal(14);
        setRadius(6);
        setMassKg(2);
        setReleased(false);
        setRunning(true);
        setSimSpeed(1);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (released) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!dragging || !canvasRef.current) return;
            const { x, y } = getPointerPos(canvasRef.current, e);
            const { cx, cy, pxPerM } = centerRef.current;
            const rM = clamp(Math.hypot(x - cx, y - cy) / pxPerM, 2, 11);
            setRadius(Math.round(rM * 2) / 2);
            thetaRef.current = Math.atan2(y - cy, x - cx);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
          aria-label="সমবৃত্তাকার গতি সিমুলেশন"
        />
      }
      metrics={[
        { label: 'কেন্দ্রমুখী ত্বরণ (a_c)', value: `${ac.toFixed(1)} m/s²`, accentClass: 'text-rose-300' },
        { label: 'কেন্দ্রমুখী বল (F_c)', value: `${fc.toFixed(1)} N`, accentClass: 'text-amber-300' },
        { label: 'পর্যায়কাল (T)', value: `${period.toFixed(2)} s`, accentClass: 'text-sky-300' },
        { label: 'অবস্থা', value: released ? 'স্পর্শকীয় মুক্তি' : 'বৃত্তাকার ঘূর্ণন', accentClass: 'text-emerald-300' },
      ]}
      controls={
        <>
          <LabParamControl id="cm-v" label="রৈখিক দ্রুতি (v)" value={speedVal} min={4} max={28} step={1} unit="m/s" accent="emerald" inputMin={1} inputMax={60} onChange={setSpeedVal} />
          <LabParamControl id="cm-r" label="ব্যাসার্ধ (r)" value={radius} min={2} max={11} step={0.5} unit="m" accent="sky" inputMin={0.5} inputMax={50} onChange={setRadius} />
          <LabParamControl id="cm-m" label="বস্তুর ভর (m)" value={massKg} min={0.5} max={10} step={0.5} unit="kg" inputMin={0.1} inputMax={100} onChange={setMassKg} />
        </>
      }
      boardTip="হঠাৎ সুতা কেটে দিলে কেন্দ্রমুখী বল শূন্য হয় এবং বস্তু স্পর্শক বরাবর সরলরেখায় ছিটকে যায়।"
    />
  );
}

/* ============================================================================
   Chapter 04: Road Banking & Free-Body Diagram Lab (Draggable Ramp Angle!)
   ============================================================================ */
export function RoadBankingLab() {
  const [carSpeed, setCarSpeed] = useState(22);
  const [radius, setRadius] = useState(80);
  const [bankDeg, setBankDeg] = useState(18);
  const [frictionMu, setFrictionMu] = useState(0.25);
  const [mode, setMode] = useState<'fbd' | 'curve'>('fbd');
  const [running, setRunning] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phiRef = useRef(0);
  const theme = useLabStageTheme();

  const g = 9.8;
  const bankRad = (bankDeg * Math.PI) / 180;
  const tanT = Math.tan(bankRad);
  const metrics = useMemo(() => {
    const vIdeal = Math.sqrt(radius * g * tanT);
    const idealDeg = (Math.atan((carSpeed * carSpeed) / (radius * g)) * 180) / Math.PI;
    const denom = 1 - frictionMu * tanT;
    const vMax = denom > 0.02 ? Math.sqrt(radius * g * ((tanT + frictionMu) / denom)) : 99;
    const vMin =
      tanT > frictionMu ? Math.sqrt(radius * g * ((tanT - frictionMu) / (1 + frictionMu * tanT))) : 0;
    const over = carSpeed > vMax + 0.5;
    const under = vMin > 1 && carSpeed < vMin - 0.5;
    return { vIdeal, idealDeg, vMax, vMin, over, under, safe: !over && !under };
  }, [carSpeed, radius, frictionMu, tanT]);

  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) * simSpeed;
      last = now;
      if (running) phiRef.current = (phiRef.current + dt * (carSpeed / 16)) % (Math.PI * 2);

      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'sky');
          if (mode === 'fbd') {
            drawSoftCloud(ctx, width * 0.18, 42, 1.05, 0.82, isLight);
            drawSoftCloud(ctx, width * 0.72, 34, 1.25, 0.76, isLight);
            drawRollingHills(ctx, width, height - 62, isLight);
          }
          drawGrid(ctx, width, height, 30, isLight);

          if (mode === 'fbd') {
            const cx = width * 0.48;
            const groundY = height - 62;
            const rampLen = Math.min(280, width * 0.62);
            const leftX = cx - rampLen / 2;
            const rightX = leftX + rampLen * Math.cos(bankRad);
            const rightY = groundY - rampLen * Math.sin(bankRad);

            // Layered concrete ground & grass verge
            ctx.fillStyle = isLight ? '#65A30D' : '#14532D';
            ctx.fillRect(0, groundY, width, 6);
            ctx.fillStyle = isLight ? '#475569' : '#1E293B';
            ctx.fillRect(0, groundY + 6, width, height - groundY - 6);

            // Concrete road embankment wedge
            const wedgeGrad = ctx.createLinearGradient(leftX, rightY, rightX, groundY);
            wedgeGrad.addColorStop(0, isLight ? '#64748B' : '#475569');
            wedgeGrad.addColorStop(0.55, isLight ? '#475569' : '#334155');
            wedgeGrad.addColorStop(1, isLight ? '#334155' : '#0F172A');
            ctx.fillStyle = wedgeGrad;
            ctx.beginPath();
            ctx.moveTo(leftX, groundY);
            ctx.lineTo(rightX, rightY);
            ctx.lineTo(rightX, groundY);
            ctx.closePath();
            ctx.fill();

            // Red/white safety curb strip along surface edge
            const segs = 10;
            for (let s = 0; s < segs; s++) {
              const t0 = s / segs;
              const t1 = (s + 1) / segs;
              ctx.strokeStyle = s % 2 === 0 ? '#E11D48' : '#F8FAFC';
              ctx.lineWidth = 4.5;
              ctx.beginPath();
              ctx.moveTo(leftX + (rightX - leftX) * t0, groundY + (rightY - groundY) * t0);
              ctx.lineTo(leftX + (rightX - leftX) * t1, groundY + (rightY - groundY) * t1);
              ctx.stroke();
            }

            // Outer guardrail post
            ctx.fillStyle = '#94A3B8';
            ctx.fillRect(rightX - 3, rightY - 22, 6, 22);
            ctx.fillStyle = '#E2E8F0';
            ctx.fillRect(rightX - 10, rightY - 19, 14, 5);

            ctx.strokeStyle = isLight ? '#0F172A' : '#E2E8F0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(leftX - 30, groundY);
            ctx.lineTo(rightX + 30, groundY);
            ctx.stroke();

            // Angle arc θ
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(leftX, groundY, 44, -bankRad, 0);
            ctx.stroke();
            drawBadge(ctx, leftX + 60, groundY - 14, `θ=${bankDeg}°`, '#F59E0B', width, height, isLight);

            // Car center on banked ramp
            const carX = leftX + rampLen * 0.5 * Math.cos(bankRad) - 16 * Math.sin(bankRad);
            const carY = groundY - rampLen * 0.5 * Math.sin(bankRad) - 16 * Math.cos(bankRad);

            ctx.save();
            ctx.translate(carX, carY);
            ctx.rotate(-bankRad);
            // Under-chassis contact shadow
            drawContactShadow(ctx, 0, 14, 30, 5, 0.36);
            // Aerodynamic shaded car body
            const carGrad = ctx.createLinearGradient(0, -18, 0, 10);
            if (metrics.safe) {
              carGrad.addColorStop(0, '#7DD3FC');
              carGrad.addColorStop(0.45, '#0284C7');
              carGrad.addColorStop(1, '#0C4A6E');
            } else {
              carGrad.addColorStop(0, '#FDA4AF');
              carGrad.addColorStop(0.45, '#E11D48');
              carGrad.addColorStop(1, '#881337');
            }
            ctx.fillStyle = carGrad;
            ctx.beginPath();
            ctx.roundRect(-28, -4, 56, 16, 5);
            ctx.fill();
            // Cabin roof + tinted windshield
            ctx.beginPath();
            ctx.moveTo(-18, -4);
            ctx.lineTo(-10, -16);
            ctx.lineTo(12, -16);
            ctx.lineTo(20, -4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.65)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.fillStyle = 'rgba(15,23,42,0.75)';
            ctx.beginPath();
            ctx.moveTo(-14, -4);
            ctx.lineTo(-8, -13);
            ctx.lineTo(10, -13);
            ctx.lineTo(16, -4);
            ctx.closePath();
            ctx.fill();
            // Glowing headlights & tail lights
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(25, -1, 4, 5);
            ctx.fillStyle = '#DC2626';
            ctx.fillRect(-29, -1, 4, 5);
            // Realistic tires with alloy hubs
            for (const wx of [-16, 16]) {
              ctx.fillStyle = '#0F172A';
              ctx.beginPath();
              ctx.arc(wx, 11, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#CBD5E1';
              ctx.beginPath();
              ctx.arc(wx, 11, 3.6, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();

            // Free-body Force Vectors: mg, N, N sinθ, N cosθ
            drawArrow(ctx, carX, carY, carX, carY + 72, '#DC2626', 3, 8); // mg
            drawArrow(ctx, carX, carY, carX - 78 * Math.sin(bankRad), carY - 78 * Math.cos(bankRad), '#0284C7', 3, 8); // N
            drawArrow(ctx, carX, carY, carX - 78 * Math.sin(bankRad), carY, '#16A34A', 2.4, 7); // N sinθ (centripetal)

            drawBadge(ctx, carX + 26, carY + 62, 'mg', '#DC2626', width, height, isLight);
            drawBadge(ctx, carX - 78 * Math.sin(bankRad) - 14, carY - 78 * Math.cos(bankRad) - 12, 'N', '#0284C7', width, height, isLight);
            drawBadge(ctx, carX - 48, carY + 18, 'N sinθ', '#16A34A', width, height, isLight);

            // Draggable bank angle handle at top corner of ramp
            drawDragHandle(ctx, rightX, rightY, '#F59E0B', dragging, 8.5);
          } else {
            // Top-down curved track mode with grass infield, curbs & headlights
            const cx = width / 2;
            const cy = height / 2 + 6;
            const rPx = Math.min(width, height) * 0.34;
            ctx.fillStyle = isLight ? 'rgba(134,239,172,0.45)' : 'rgba(20,83,45,0.45)';
            ctx.beginPath();
            ctx.arc(cx, cy, rPx - 18, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#E11D48';
            ctx.lineWidth = 44;
            ctx.setLineDash([12, 12]);
            ctx.beginPath();
            ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.strokeStyle = isLight ? '#475569' : '#1E293B';
            ctx.lineWidth = 36;
            ctx.beginPath();
            ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(255,255,255,0.42)';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 12]);
            ctx.beginPath();
            ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            const skid = metrics.over ? Math.min(28, (carSpeed - metrics.vMax) * 2.4) : metrics.under ? -14 : 0;
            const px = cx + (rPx + skid) * Math.cos(phiRef.current);
            const py = cy + (rPx + skid) * Math.sin(phiRef.current);
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(phiRef.current + Math.PI / 2);
            // Headlight cones
            const hl = ctx.createLinearGradient(14, 0, 48, 0);
            hl.addColorStop(0, 'rgba(254,240,138,0.48)');
            hl.addColorStop(1, 'rgba(254,240,138,0)');
            ctx.fillStyle = hl;
            ctx.beginPath();
            ctx.moveTo(14, -7);
            ctx.lineTo(48, -18);
            ctx.lineTo(48, 18);
            ctx.lineTo(14, 7);
            ctx.closePath();
            ctx.fill();
            // Car body
            ctx.fillStyle = metrics.safe ? '#0284C7' : '#E11D48';
            ctx.beginPath();
            ctx.roundRect(-15, -9, 30, 18, 5);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(-5, -6.5, 11, 13);
            ctx.fillStyle = '#E0F2FE';
            ctx.fillRect(-2, -5.5, 6, 11);
            ctx.restore();
            drawArrow(ctx, px, py, cx, cy, '#16A34A', 2.4, 8);
          }

          drawBadge(
            ctx,
            width / 2,
            24,
            metrics.safe ? '✓ নিরাপদে বাঁক নিচ্ছে' : metrics.over ? '▲ বাইরে ছিটকে যাচ্ছে!' : '▼ ভেতরে পিছলে যাচ্ছে!',
            metrics.safe ? '#16A34A' : '#E11D48',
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
  }, [carSpeed, radius, bankDeg, bankRad, frictionMu, mode, running, simSpeed, dragging, metrics, theme]);

  return (
    <LabShell
      formula="tan θ = v² / (r g)"
      symbolGuide="θ = ব্যাংকিং কোণ · v = বেগ · μ = ঘর্ষণ গুণাঙ্ক"
      dragHint="রাস্তার ডানদিকের হলুদ মাথা টেনে ঢাল (θ) বদলাও"
      running={running}
      speed={simSpeed}
      onSpeedChange={setSimSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      extraHeaderAction={
        <div className="flex rounded-md overflow-hidden border border-[#2E384E] text-[10.5px]">
          <button
            type="button"
            onClick={() => setMode('fbd')}
            className={`px-2 py-1 cursor-pointer ${mode === 'fbd' ? 'bg-amber-400 text-[#14110A] font-bold' : 'bg-[#191F2E] text-slate-300'}`}
          >
            FBD
          </button>
          <button
            type="button"
            onClick={() => setMode('curve')}
            className={`px-2 py-1 cursor-pointer ${mode === 'curve' ? 'bg-sky-400 text-[#07121E] font-bold' : 'bg-[#191F2E] text-slate-300'}`}
          >
            বাঁক
          </button>
        </div>
      }
      onReset={() => {
        setCarSpeed(22);
        setRadius(80);
        setBankDeg(18);
        setFrictionMu(0.25);
        setMode('fbd');
        setRunning(true);
      }}
      canvas={
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (mode !== 'fbd') return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (!dragging || !canvasRef.current) return;
            const { y } = getPointerPos(canvasRef.current, e);
            const h = canvasRef.current.clientHeight;
            const deg = Math.round(clamp((h - 62 - y) * 0.25, 0, 42));
            setBankDeg(deg);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${mode === 'fbd' ? (dragging ? 'cursor-grabbing' : 'cursor-ns-resize') : ''}`}
          aria-label="রাস্তার ব্যাংকিং সিমুলেশন"
        />
      }
      metrics={[
        { label: 'আদর্শ কোণ', value: `${metrics.idealDeg.toFixed(1)}°`, accentClass: 'text-amber-300' },
        { label: 'আদর্শ বেগ (μ=0)', value: `${metrics.vIdeal.toFixed(1)} m/s`, accentClass: 'text-sky-300' },
        { label: 'সর্বোচ্চ নিরাপদ বেগ', value: `${metrics.vMax.toFixed(1)} m/s`, accentClass: 'text-emerald-300' },
        { label: 'নিরাপত্তা', value: metrics.safe ? 'নিরাপদ' : 'ঝুঁকিপূর্ণ', accentClass: metrics.safe ? 'text-emerald-300' : 'text-rose-300' },
      ]}
      controls={
        <>
          <LabParamControl id="rb-v" label="গাড়ির বেগ (v)" value={carSpeed} min={5} max={45} step={1} unit="m/s" accent="rose" inputMin={1} inputMax={90} onChange={setCarSpeed} />
          <LabParamControl id="rb-r" label="বাঁকের ব্যাসার্ধ (r)" value={radius} min={25} max={180} step={5} unit="m" accent="sky" inputMin={5} inputMax={1000} onChange={setRadius} />
          <LabParamControl id="rb-th" label="ব্যাংকিং কোণ (θ)" value={bankDeg} min={0} max={42} step={1} unit="°" inputMin={0} inputMax={60} onChange={setBankDeg} />
          <LabParamControl id="rb-mu" label="ঘর্ষণ গুণাঙ্ক (μ)" value={frictionMu} min={0} max={0.8} step={0.05} accent="emerald" inputMin={0} inputMax={1.5} onChange={setFrictionMu} />
        </>
      }
      boardTip="ঘর্ষণ না থাকলে tan θ = v²/(rg); ঘর্ষণ থাকলে সর্বোচ্চ নিরাপদ বেগ আরও বেড়ে যায়।"
    />
  );
}

/* ============================================================================
   Chapter 05: Well Pump & Work/Efficiency Lab (Draggable Water Level!)
   ============================================================================ */
export function WellPumpLab() {
  const [depthH, setDepthH] = useState(12);
  const [waterCol, setWaterCol] = useState(8);
  const [radius, setRadius] = useState(1.2);
  const [efficiency, setEfficiency] = useState(75);
  const [pumpTime, setPumpTime] = useState(60);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const geomRef = useRef({ topY: 64, wellH: 230 });
  const theme = useLabStageTheme();

  const metrics = useMemo(() => {
    const safeWater = Math.min(waterCol, depthH);
    const emptyTop = depthH - safeWater;
    const hAvg = emptyTop + safeWater / 2;
    const volume = Math.PI * radius * radius * safeWater;
    const mass = volume * 1000;
    const workKJ = (mass * 9.8 * hAvg) / 1000;
    const pOutKw = workKJ / pumpTime;
    const pInKw = pOutKw / (efficiency / 100);
    return { safeWater, emptyTop, hAvg, workKJ, pOutKw, pInKw };
  }, [depthH, waterCol, radius, efficiency, pumpTime]);

  useEffect(() => {
    let animId = 0;
    let phase = 0;

    const render = () => {
      if (running) phase += 0.1 * speed;
      const canvas = canvasRef.current;
      if (canvas) {
        const frame = prepareCanvas(canvas);
        if (frame) {
          const { ctx, width, height } = frame;
          const isLight = theme === 'light';
          drawLabBackdrop(ctx, width, height, theme, 'sky');
          drawSoftCloud(ctx, width * 0.14, 28, 0.72, 0.78, isLight);
          drawSoftCloud(ctx, width * 0.78, 24, 0.85, 0.74, isLight);

          const wellW = Math.min(160, width * 0.34);
          const wellX = width * 0.28;
          const wellTopY = 64;
          const wellH = height - 104;
          geomRef.current = { topY: wellTopY, wellH };

          // Layered earth & bedrock flanking the well
          const earthGrad = ctx.createLinearGradient(0, wellTopY, 0, height);
          earthGrad.addColorStop(0, isLight ? '#92400E' : '#1E293B');
          earthGrad.addColorStop(0.55, isLight ? '#78350F' : '#0F172A');
          earthGrad.addColorStop(1, isLight ? '#451A03' : '#020617');
          ctx.fillStyle = earthGrad;
          ctx.fillRect(0, wellTopY, wellX, height - wellTopY);
          ctx.fillRect(wellX + wellW, wellTopY, width - (wellX + wellW), height - wellTopY);

          // Lush lawn strip
          ctx.fillStyle = isLight ? '#65A30D' : '#14532D';
          ctx.fillRect(0, wellTopY - 8, wellX, 9);
          ctx.fillRect(wellX + wellW, wellTopY - 8, width - (wellX + wellW), 9);

          // Concrete surface collar rim
          ctx.fillStyle = isLight ? '#CBD5E1' : '#64748B';
          ctx.fillRect(wellX - 10, wellTopY - 12, wellW + 20, 12);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(wellX - 10, wellTopY - 12, wellW + 20, 12);

          // Dark shaded inner shaft
          const shaftGrad = ctx.createLinearGradient(wellX, 0, wellX + wellW, 0);
          shaftGrad.addColorStop(0, isLight ? '#94A3B8' : '#020617');
          shaftGrad.addColorStop(0.5, isLight ? '#E2E8F0' : '#1E293B');
          shaftGrad.addColorStop(1, isLight ? '#94A3B8' : '#020617');
          ctx.fillStyle = shaftGrad;
          ctx.fillRect(wellX, wellTopY, wellW, wellH);

          // Staggered brickwork walls on left and right edges of shaft
          for (let row = 0; row * 12 < wellH; row++) {
            const by = wellTopY + row * 12;
            const col = row % 2 === 0 ? '#9A3412' : '#B45309';
            ctx.fillStyle = isLight ? col : '#334155';
            ctx.fillRect(wellX - 8, by + 1, 9, 10);
            ctx.fillRect(wellX + wellW - 1, by + 1, 9, 10);
          }

          ctx.strokeStyle = isLight ? '#334155' : '#64748B';
          ctx.lineWidth = 2.4;
          ctx.strokeRect(wellX, wellTopY, wellW, wellH);

          // Water column with glossy caustic gradient & surface wave
          const pxPerM = wellH / depthH;
          const wH = metrics.safeWater * pxPerM;
          const wTop = wellTopY + wellH - wH;
          const wGrad = ctx.createLinearGradient(0, wTop, 0, wellTopY + wellH);
          wGrad.addColorStop(0, '#7DD3FC');
          wGrad.addColorStop(0.28, '#0EA5E9');
          wGrad.addColorStop(1, '#0C4A6E');
          ctx.fillStyle = wGrad;
          ctx.beginPath();
          ctx.moveTo(wellX + 2, wellTopY + wellH - 2);
          ctx.lineTo(wellX + 2, wTop);
          for (let x = 0; x <= wellW - 4; x += 12) {
            ctx.lineTo(wellX + 2 + x, wTop + Math.sin(phase + x * 0.08) * (running ? 2.5 : 0));
          }
          ctx.lineTo(wellX + wellW - 2, wellTopY + wellH - 2);
          ctx.closePath();
          ctx.fill();
          // Glossy glass reflection inside well water
          drawGlassSheen(ctx, wellX + 8, wTop + 6, wellW - 16, Math.max(8, wH - 12));

          // Center-of-mass average lift line h_avg
          const comY = wellTopY + metrics.hAvg * pxPerM;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(wellX - 18, comY);
          ctx.lineTo(wellX + wellW + 18, comY);
          ctx.stroke();
          ctx.restore();
          drawBadge(ctx, wellX - 54, comY, `h̄=${metrics.hAvg.toFixed(1)}m`, '#F59E0B', width, height, isLight);

          // Draggable handle on water surface
          drawDragHandle(ctx, wellX + wellW / 2, wTop, '#0284C7', dragging, 8);

          // Metallic flanged pump pipe & motor at surface
          const pipeX = wellX + wellW * 0.72;
          const pipeGrad = ctx.createLinearGradient(pipeX, 0, pipeX + 12, 0);
          pipeGrad.addColorStop(0, '#334155');
          pipeGrad.addColorStop(0.45, '#CBD5E1');
          pipeGrad.addColorStop(1, '#1E293B');
          ctx.fillStyle = pipeGrad;
          ctx.fillRect(pipeX, wellTopY - 26, 12, wellH * 0.85 + 26);
          // Pipe flanges with bolts
          for (const fy of [wellTopY + 34, wellTopY + wellH * 0.48]) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(pipeX - 4, fy, 20, 5);
          }
          if (running) {
            ctx.fillStyle = '#BAE6FD';
            for (let k = 0; k < 6; k++) {
              const dy = (phase * 14 + k * 38) % (wellH * 0.82);
              ctx.beginPath();
              ctx.arc(pipeX + 6, wellTopY + wellH * 0.82 - dy, 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
            // Flowing discharge water arc from spout
            ctx.strokeStyle = '#38BDF8';
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pipeX + 28, wellTopY - 28);
            ctx.quadraticCurveTo(pipeX + 44, wellTopY - 28, pipeX + 48, wellTopY - 8);
            ctx.stroke();
          }
          // Detailed crimson pump housing with cooling fins
          const motorGrad = ctx.createLinearGradient(pipeX - 14, wellTopY - 42, pipeX - 14, wellTopY - 14);
          motorGrad.addColorStop(0, '#FB7185');
          motorGrad.addColorStop(0.5, '#E11D48');
          motorGrad.addColorStop(1, '#881337');
          ctx.fillStyle = motorGrad;
          ctx.beginPath();
          ctx.roundRect(pipeX - 14, wellTopY - 42, 44, 26, 5);
          ctx.fill();
          ctx.strokeStyle = '#4C0519';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          drawBolt(ctx, pipeX - 10, wellTopY - 38, 2);
          drawBolt(ctx, pipeX + 26, wellTopY - 38, 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 9px "IBM Plex Mono", monospace';
          ctx.fillText('PUMP', pipeX - 5, wellTopY - 26);

          // Power comparison bars on right
          const effFrac = efficiency / 100;
          drawEnergyBars(
            ctx,
            width - 134,
            wellTopY + 12,
            112,
            148,
            [
              { label: 'P_in', fraction: 1, color: '#E11D48' },
              { label: 'P_out', fraction: effFrac, color: '#10B981' },
            ],
            isLight,
            `দক্ষতা ${efficiency}%`,
          );

          ctx.restore();
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [depthH, waterCol, efficiency, running, speed, dragging, metrics, theme]);

  return (
    <LabShell
      formula="W = m g h_avg · η = P_out / P_in × 100%"
      symbolGuide="h_avg = ভরকেন্দ্রের গড় সরণ · η = কর্মদক্ষতা"
      dragHint="পানির উপরের নীল গোল হ্যান্ডেল টেনে স্তর বদলাও"
      running={running}
      speed={speed}
      onSpeedChange={setSpeed}
      onToggleRun={() => setRunning((r) => !r)}
      onReset={() => {
        setDepthH(12);
        setWaterCol(8);
        setRadius(1.2);
        setEfficiency(75);
        setPumpTime(60);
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
            const { topY, wellH } = geomRef.current;
            const frac = clamp((topY + wellH - y) / wellH, 0.05, 1);
            setWaterCol(Math.round(frac * depthH * 2) / 2);
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
            setDragging(false);
          }}
          className={`w-full h-full block touch-none ${dragging ? 'cursor-grabbing' : 'cursor-ns-resize'}`}
          aria-label="কুয়া ও পাম্প কর্মদক্ষতা সিমুলেশন"
        />
      }
      metrics={[
        { label: 'গড় উচ্চতা (h_avg)', value: `${metrics.hAvg.toFixed(2)} m`, accentClass: 'text-amber-300' },
        { label: 'মোট কাজ (W)', value: `${metrics.workKJ.toFixed(0)} kJ`, accentClass: 'text-sky-300' },
        { label: 'আউটপুট ক্ষমতা', value: `${metrics.pOutKw.toFixed(2)} kW`, accentClass: 'text-emerald-300' },
        { label: 'ইনপুট ক্ষমতা', value: `${metrics.pInKw.toFixed(2)} kW`, accentClass: 'text-rose-300' },
      ]}
      controls={
        <>
          <LabParamControl id="wp-h" label="কুয়ার গভীরতা (H)" value={depthH} min={4} max={25} step={1} unit="m" inputMin={1} inputMax={100} onChange={setDepthH} />
          <LabParamControl id="wp-w" label="পানির উচ্চতা (h)" value={metrics.safeWater} min={1} max={depthH} step={0.5} unit="m" accent="sky" inputMin={0.5} inputMax={depthH} onChange={setWaterCol} />
          <LabParamControl id="wp-r" label="কুয়ার ব্যাসার্ধ (r)" value={radius} min={0.5} max={3.0} step={0.1} unit="m" accent="emerald" inputMin={0.1} inputMax={15} onChange={setRadius} />
          <LabParamControl id="wp-e" label="কর্মদক্ষতা (η)" value={efficiency} min={25} max={100} step={5} unit="%" accent="rose" inputMin={5} inputMax={100} onChange={setEfficiency} />
          <LabParamControl id="wp-t" label="সময় (t)" value={pumpTime} min={10} max={240} step={10} unit="s" inputMin={1} inputMax={3600} onChange={setPumpTime} />
        </>
      }
      boardTip="সম্পূর্ণ পানি তুলতে ভরকেন্দ্রের গড় সরণ হবে খালি অংশের গভীরতা + (পানির স্তরের অর্ধেক)।"
    />
  );
}

export function LabAudioBadgeIcon({ enabled }: { enabled: boolean }) {
  return enabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />;
}
