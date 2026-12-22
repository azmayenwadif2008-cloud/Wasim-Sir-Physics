import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Compass,
  Hand,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  StepForward,
  Sun,
  Timer,
  X,
} from 'lucide-react';

export type LabStageTheme = 'light' | 'dark';

const LabThemeContext = createContext<LabStageTheme>('light');

export function useLabStageTheme(): LabStageTheme {
  return useContext(LabThemeContext);
}

export interface LabMetric {
  label: string;
  value: string;
  accentClass?: string;
}

interface LabShellProps {
  formula?: string;
  symbolGuide?: string;
  dragHint?: string;
  canvas: ReactNode;
  metrics: LabMetric[];
  controls: ReactNode;
  boardTip: string;
  running?: boolean;
  onToggleRun?: () => void;
  onStep?: () => void;
  speed?: number;
  onSpeedChange?: (next: number) => void;
  onReset: () => void;
  extraHeaderAction?: ReactNode;
  defaultTheme?: LabStageTheme;
  forceSpaceTheme?: boolean;
}

const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5] as const;

export function LabShell({
  formula,
  symbolGuide,
  dragHint,
  canvas,
  metrics,
  controls,
  boardTip,
  running,
  onToggleRun,
  onStep,
  speed,
  onSpeedChange,
  onReset,
  extraHeaderAction,
  defaultTheme = 'light',
  forceSpaceTheme = false,
}: LabShellProps) {
  const [stageTheme, setStageTheme] = useState<LabStageTheme>(defaultTheme);
  const [showRuler, setShowRuler] = useState(false);
  const [showStopwatch, setShowStopwatch] = useState(false);
  const [showProtractor, setShowProtractor] = useState(false);

  const effectiveTheme: LabStageTheme = forceSpaceTheme ? 'dark' : stageTheme;

  return (
    <LabThemeContext.Provider value={effectiveTheme}>
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#2B3345] rounded-2xl overflow-hidden bg-[#131722] text-slate-100 shadow-[0_18px_50px_rgba(0,0,0,0.4)]">
        {/* Left Zone: Interactive PhET Sandbox Stage + Playback Bar + Live Metrics */}
        <div className="lg:col-span-8 flex flex-col border-b lg:border-b-0 lg:border-r border-[#2B3345]">
          {/* Stage Top Toolbar: Formula Guide + Draggable Tools + Theme Switch */}
          <div className="px-3 sm:px-4 py-2.5 border-b border-[#2B3345] flex flex-wrap items-center justify-between gap-2 bg-[#0F131C]">
            <div className="min-w-0 flex-1">
              {formula ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  <span className="font-mono text-xs font-semibold text-amber-300 tracking-tight">
                    {formula}
                  </span>
                  {symbolGuide && (
                    <span className="text-[11px] text-slate-400 truncate max-w-full">
                      {symbolGuide}
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-[11px] sm:text-xs font-sans text-sky-300 font-medium tracking-tight block leading-relaxed">
                  {symbolGuide ?? 'ইন্টারঅ্যাক্টিভ ফিজিক্স সিমুলেশন'}
                </span>
              )}
            </div>

            {/* PhET Instrument Tray */}
            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {extraHeaderAction}
              <button
                type="button"
                onClick={() => setShowRuler((v) => !v)}
                title="রুলার (স্কেল) টেনে এনে মাপো"
                aria-pressed={showRuler}
                className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  showRuler
                    ? 'bg-amber-400 text-[#14110A] border-amber-300 font-semibold'
                    : 'bg-[#191F2E] text-slate-200 border-[#2E384E] hover:border-amber-400/60'
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">স্কেল</span>
              </button>
              <button
                type="button"
                onClick={() => setShowProtractor((v) => !v)}
                title="চাঁদা (Protractor) দিয়ে কোণ মাপো"
                aria-pressed={showProtractor}
                className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  showProtractor
                    ? 'bg-sky-400 text-[#07121E] border-sky-300 font-semibold'
                    : 'bg-[#191F2E] text-slate-200 border-[#2E384E] hover:border-sky-400/60'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">চাঁদা</span>
              </button>
              <button
                type="button"
                onClick={() => setShowStopwatch((v) => !v)}
                title="স্টপওয়াচ চালু করো"
                aria-pressed={showStopwatch}
                className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                  showStopwatch
                    ? 'bg-emerald-400 text-[#06140E] border-emerald-300 font-semibold'
                    : 'bg-[#191F2E] text-slate-200 border-[#2E384E] hover:border-emerald-400/60'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">সময়</span>
              </button>
              {!forceSpaceTheme && (
                <button
                  type="button"
                  onClick={() => setStageTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                  title={effectiveTheme === 'light' ? 'ডার্ক ল্যাব মোড' : 'লাইট PhET মোড'}
                  aria-label="ল্যাব ব্যাকগ্রাউন্ড পরিবর্তন"
                  className="inline-flex items-center justify-center p-1.5 rounded-md border bg-[#191F2E] text-slate-200 border-[#2E384E] hover:border-white/50 transition-colors cursor-pointer"
                >
                  {effectiveTheme === 'light' ? (
                    <Moon className="w-3.5 h-3.5 text-sky-300" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Interactive Stage Viewport */}
          <div
            className={`relative h-[340px] sm:h-[420px] w-full overflow-hidden select-none ${
              effectiveTheme === 'light' ? 'bg-[#F8FAFC]' : 'bg-[#0B101B]'
            }`}
          >
            {canvas}

            {dragHint && (
              <div
                className={`pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium backdrop-blur-sm border ${
                  effectiveTheme === 'light'
                    ? 'bg-white/85 text-slate-800 border-slate-300/80 shadow-sm'
                    : 'bg-[#0B101B]/80 text-slate-100 border-white/15'
                }`}
              >
                <Hand className="w-3 h-3 text-amber-500 shrink-0" />
                <span>{dragHint}</span>
              </div>
            )}

            {showRuler && <DraggableRuler onClose={() => setShowRuler(false)} />}
            {showProtractor && <DraggableProtractor onClose={() => setShowProtractor(false)} />}
            {showStopwatch && <DraggableStopwatch onClose={() => setShowStopwatch(false)} />}
          </div>

          {/* Unified PhET Playback & Speed Deck */}
          <div className="px-3 sm:px-4 py-2.5 border-t border-[#2B3345] bg-[#0F131C] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {onToggleRun && typeof running === 'boolean' && (
                <button
                  type="button"
                  onClick={onToggleRun}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px] ${
                    running
                      ? 'bg-amber-400 hover:bg-amber-300 text-[#14110A]'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-[#05140C]'
                  }`}
                >
                  {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{running ? 'পজ করো' : 'চালাও'}</span>
                </button>
              )}

              {onStep && (
                <button
                  type="button"
                  onClick={onStep}
                  title="এক ধাপ এগোও"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#191F2E] border border-[#2E384E] hover:border-sky-400/70 text-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
                >
                  <StepForward className="w-3.5 h-3.5 text-sky-300" />
                  <span className="hidden sm:inline">ধাপ</span>
                </button>
              )}

              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#191F2E] border border-[#2E384E] hover:border-white/50 hover:bg-[#232B3E] text-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap min-h-[36px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>রিসেট</span>
              </button>
            </div>

            {onSpeedChange && typeof speed === 'number' && (
              <div className="flex items-center gap-1 bg-[#161B27] border border-[#2B3345] p-0.5 rounded-lg">
                <span className="text-[10px] text-slate-400 px-1.5 font-medium hidden sm:inline">
                  গতি
                </span>
                {SPEED_OPTIONS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onSpeedChange(sp)}
                    className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      Math.abs(speed - sp) < 0.01
                        ? 'bg-sky-400 text-[#07121E] font-bold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sp === 0.25 ? '০.২৫×' : sp === 0.5 ? '০.৫×' : sp === 1 ? '১×' : '১.৫×'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Tabular Metrics (auto-formats ∞ and Impossible/NaN outputs) */}
          {(() => {
            const sanitize = (raw: string): { display: string; kind: 'normal' | 'inf' | 'impossible' } => {
              const s = String(raw ?? '');
              if (/\bNaN\b/i.test(s) || /undefined/i.test(s)) {
                return { display: 'অসম্ভব (Not Possible)', kind: 'impossible' };
              }
              if (/অসম্ভব|ম্যাক শক/.test(s)) {
                return { display: s, kind: 'impossible' };
              }
              if (/-Infinity/i.test(s)) {
                return { display: s.replace(/-Infinity/gi, '−∞ (অসীম)'), kind: 'inf' };
              }
              if (/Infinity/i.test(s)) {
                return { display: s.replace(/Infinity/gi, '∞ (অসীম)'), kind: 'inf' };
              }
              return { display: s, kind: 'normal' };
            };

            const processed = metrics.map((m) => ({ ...m, ...sanitize(m.value) }));
            const hasImpossible = processed.some((p) => p.kind === 'impossible');
            const hasInf = processed.some((p) => p.kind === 'inf');

            return (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#2B3345] bg-[#101520]">
                  {processed.map((m, idx) => (
                    <div
                      key={m.label}
                      className={`p-3 sm:p-3.5 border-[#2B3345] ${
                        idx < 2 ? 'border-b sm:border-b-0' : ''
                      } ${idx % 2 === 0 ? 'border-r' : ''} ${
                        idx < 3 ? 'sm:border-r' : 'sm:border-r-0'
                      }`}
                    >
                      <div className="text-[11px] text-slate-400 mb-0.5 truncate">{m.label}</div>
                      <div
                        title={m.display}
                        className={`font-mono text-sm sm:text-base font-semibold tabular-nums truncate ${
                          m.kind === 'impossible'
                            ? 'text-rose-400'
                            : m.kind === 'inf'
                              ? 'text-amber-300'
                              : (m.accentClass ?? 'text-slate-100')
                        }`}
                      >
                        {m.display}
                      </div>
                    </div>
                  ))}
                </div>

                {(hasImpossible || hasInf) && (
                  <div
                    className={`px-3.5 py-2 border-t text-xs leading-relaxed ${
                      hasImpossible
                        ? 'bg-rose-950/55 border-rose-500/40 text-rose-200'
                        : 'bg-amber-950/45 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    {hasImpossible ? (
                      <span>
                        <strong className="font-semibold">ফলাফল অসম্ভব / অসংজ্ঞায়িত:</strong> প্রদত্ত মানে শূন্য দিয়ে ভাগ, ঋণাত্মক বর্গমূল বা অবাস্তব ভৌত অবস্থা তৈরি হয়েছে — বাস্তবে এই শর্ত পূরণ হওয়া সম্ভব নয়।
                      </span>
                    ) : (
                      <span>
                        <strong className="font-semibold">অসীম (∞) ফলাফল:</strong> ইনপুট মান অত্যন্ত বড় বা অসীম (∞) হওয়ায় এই রাশিটির তাত্ত্বিক আউটপুট অসীমে পৌঁছায়।
                      </span>
                    )}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* Right Zone: Control Deck + Board Exam Tip */}
        <div className="lg:col-span-4 p-4 sm:p-5 flex flex-col justify-between bg-[#151A26]">
          <div className="space-y-4">{controls}</div>

          <div className="mt-5 pt-4 border-t border-[#2B3345] text-xs text-slate-300 leading-relaxed">
            <span className="text-amber-300 font-semibold">বোর্ড পরীক্ষার টিপস: </span>
            {boardTip}
          </div>
        </div>
      </div>
    </LabThemeContext.Provider>
  );
}

/* ============================================================================
   Draggable Lab Instruments (PhET-style Ruler, Protractor, Stopwatch)
   ============================================================================ */
function useOverlayDrag(initialX: number, initialY: number) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    setPos({
      x: Math.max(-20, dragRef.current.origX + (e.clientX - dragRef.current.startX)),
      y: Math.max(0, dragRef.current.origY + (e.clientY - dragRef.current.startY)),
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  return { pos, onPointerDown, onPointerMove, onPointerUp };
}

function DraggableRuler({ onClose }: { onClose: () => void }) {
  const { pos, onPointerDown, onPointerMove, onPointerUp } = useOverlayDrag(24, 240);
  const ticks = Array.from({ length: 51 }, (_, i) => i);
  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="absolute top-0 left-0 z-20 w-[260px] sm:w-[310px] h-[48px] bg-amber-100/92 border border-amber-700/70 rounded-md shadow-lg cursor-grab active:cursor-grabbing touch-none select-none"
    >
      <div className="flex items-start justify-between h-5 px-1.5">
        {ticks.map((t) => {
          const isMajor = t % 10 === 0;
          const isMid = t % 5 === 0 && !isMajor;
          return (
            <div key={t} className="flex flex-col items-center">
              <div
                className={`w-[1px] bg-slate-900 ${
                  isMajor ? 'h-4' : isMid ? 'h-2.5' : 'h-1.5'
                }`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between px-1.5 text-[9px] font-mono font-bold text-slate-900 leading-none">
        <span>0</span>
        <span>1</span>
        <span>2</span>
        <span>3</span>
        <span>4</span>
        <span>5 cm</span>
      </div>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
        aria-label="স্কেল বন্ধ করো"
        className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

function DraggableProtractor({ onClose }: { onClose: () => void }) {
  const { pos, onPointerDown, onPointerMove, onPointerUp } = useOverlayDrag(60, 120);
  const marks = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180];
  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="absolute top-0 left-0 z-20 w-[196px] h-[106px] cursor-grab active:cursor-grabbing touch-none select-none"
    >
      <svg viewBox="0 0 200 110" className="w-full h-full drop-shadow-md">
        <path
          d="M 10 100 A 90 90 0 0 1 190 100 Z"
          fill="rgba(224, 242, 254, 0.72)"
          stroke="#0369A1"
          strokeWidth="2"
        />
        <line x1="10" y1="100" x2="190" y2="100" stroke="#0369A1" strokeWidth="1.5" />
        <line x1="100" y1="100" x2="100" y2="90" stroke="#DC2626" strokeWidth="2" />
        {marks.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = 100 + 78 * Math.cos(rad);
          const y1 = 100 - 78 * Math.sin(rad);
          const x2 = 100 + 90 * Math.cos(rad);
          const y2 = 100 - 90 * Math.sin(rad);
          const tx = 100 + 66 * Math.cos(rad);
          const ty = 100 - 66 * Math.sin(rad);
          return (
            <g key={deg}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0C4A6E" strokeWidth="1.3" />
              {deg % 30 === 0 && (
                <text
                  x={tx}
                  y={ty + 3}
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                  fill="#0C4A6E"
                  textAnchor="middle"
                >
                  {deg}°
                </text>
              )}
            </g>
          );
        })}
        <circle cx="100" cy="100" r="3" fill="#DC2626" />
      </svg>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onClose}
        aria-label="চাঁদা বন্ধ করো"
        className="absolute top-0 right-1 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}

function DraggableStopwatch({ onClose }: { onClose: () => void }) {
  const { pos, onPointerDown, onPointerMove, onPointerUp } = useOverlayDrag(18, 44);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!active) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      setElapsedMs((prev) => prev + (now - last));
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  const sec = (elapsedMs / 1000).toFixed(2);
  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      className="absolute top-0 left-0 z-20 w-[148px] bg-[#0F172A]/95 border border-emerald-400/60 rounded-xl p-2.5 shadow-xl cursor-grab active:cursor-grabbing touch-none select-none"
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-semibold text-emerald-300">স্টপওয়াচ</span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onClose}
          aria-label="স্টপওয়াচ বন্ধ করো"
          className="text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="font-mono text-lg font-bold text-white tabular-nums text-center bg-black/50 rounded-md py-1 mb-2 border border-white/10">
        {sec} s
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setActive((v) => !v)}
          className={`flex-1 py-1 text-[10px] font-bold rounded cursor-pointer ${
            active ? 'bg-amber-400 text-[#14110A]' : 'bg-emerald-500 text-[#05140C]'
          }`}
        >
          {active ? 'থামাও' : 'শুরু'}
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            setActive(false);
            setElapsedMs(0);
          }}
          className="px-2 py-1 text-[10px] font-semibold rounded bg-slate-700 text-slate-100 hover:bg-slate-600 cursor-pointer"
        >
          ০
        </button>
      </div>
    </div>
  );
}

interface LabParamControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accent?: 'amber' | 'sky' | 'emerald' | 'rose';
  onChange: (next: number) => void;
  extraNote?: string;
  inputMin?: number;
  inputMax?: number;
  footer?: ReactNode;
}

function formatParamDisplay(v: number): string {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '-∞';
  if (Number.isNaN(v)) return '0';
  return String(v);
}

function parseParamInput(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (s === '') return null;
  if (s === '∞' || s === '+∞' || s === 'inf' || s === '+inf' || s === 'infinity' || s === '+infinity') {
    return Infinity;
  }
  if (s === '-∞' || s === '-inf' || s === '-infinity') {
    return -Infinity;
  }
  const parsed = Number(s);
  if (Number.isFinite(parsed) || parsed === Infinity || parsed === -Infinity) {
    return parsed;
  }
  return null;
}

export function LabParamControl({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  accent = 'amber',
  onChange,
  extraNote,
  footer,
}: LabParamControlProps) {
  const [draft, setDraft] = useState(formatParamDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(formatParamDisplay(value));
    }
  }, [value, focused]);

  const commitDraft = (raw: string) => {
    const parsed = parseParamInput(raw);
    if (parsed === null) {
      setDraft(formatParamDisplay(value));
      return;
    }
    onChange(parsed);
    setDraft(formatParamDisplay(parsed));
  };

  const isInf = !Number.isFinite(value);

  const accentText =
    accent === 'sky'
      ? 'text-sky-300'
      : accent === 'emerald'
        ? 'text-emerald-300'
        : accent === 'rose'
          ? 'text-rose-300'
          : 'text-amber-300';
  const sliderAccent =
    accent === 'sky'
      ? 'accent-[#38BDF8]'
      : accent === 'emerald'
        ? 'accent-[#34D399]'
        : accent === 'rose'
          ? 'accent-[#FB7185]'
          : 'accent-[#FBBF24]';
  const borderFocus =
    accent === 'sky'
      ? 'focus:border-sky-400'
      : accent === 'emerald'
        ? 'focus:border-emerald-400'
        : accent === 'rose'
          ? 'focus:border-rose-400'
          : 'focus:border-amber-400';

  const sliderVal = value === Infinity ? max : value === -Infinity ? min : Number.isNaN(value) ? min : Math.min(max, Math.max(min, value));

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-1.5">
        <label htmlFor={id} className="font-medium text-slate-200 leading-snug">
          {label}
          {extraNote && (
            <span className="ml-1.5 text-[11px] font-mono text-slate-400">{extraNote}</span>
          )}
        </label>
        <div className="flex items-center gap-1 shrink-0">
          <input
            id={`${id}-num`}
            type="text"
            inputMode="text"
            aria-label={`${label} ম্যানুয়াল মান (যেকোনো সংখ্যা বা ∞)`}
            placeholder="∞ / মান"
            value={draft}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                commitDraft(draft);
                (e.currentTarget as HTMLInputElement).blur();
              }
            }}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              const parsed = parseParamInput(raw);
              if (parsed !== null && raw !== '-') {
                onChange(parsed);
              }
            }}
            className={`w-[76px] px-2 py-1 text-right text-xs font-mono font-semibold tabular-nums bg-[#0B0F19] border rounded-md ${
              isInf ? 'border-amber-400 text-amber-300' : `border-[#2E384E] ${accentText}`
            } ${borderFocus} focus:outline-none`}
          />
          <button
            type="button"
            title={value === Infinity ? 'স্বাভাবিক মানে ফেরত যাও' : 'ইনফিনিটি (∞) বসাও'}
            onClick={() => {
              const next = value === Infinity ? max : Infinity;
              setDraft(formatParamDisplay(next));
              onChange(next);
            }}
            className={`px-1.5 py-1 text-xs font-mono font-bold rounded-md border transition-colors cursor-pointer leading-none ${
              isInf
                ? 'bg-amber-400 text-[#14110A] border-amber-300'
                : 'bg-[#0B0F19] text-slate-400 border-[#2E384E] hover:text-amber-300 hover:border-amber-400/60'
            }`}
          >
            ∞
          </button>
          {unit && (
            <span className="text-[11px] font-mono text-slate-400 min-w-[24px]">{unit}</span>
          )}
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={sliderVal}
        onChange={(e) => {
          const next = Number(e.target.value);
          setDraft(String(next));
          onChange(next);
        }}
        className={`w-full ${sliderAccent} cursor-pointer h-2`}
      />
      <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-0.5 tabular-nums">
        <span>{min}</span>
        <span>{Number(((min + max) / 2).toFixed(2))}</span>
        <span>{max} · ∞</span>
      </div>
      {footer}
    </div>
  );
}
