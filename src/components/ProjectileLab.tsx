import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  CapillaryRiseLab,
  DopplerEffectLab,
  GravityOrbitLab,
  IdealGasLab,
  PendulumShmLab,
  WaveBeatsLab,
  YoungModulusLab,
} from './labs/MatterWaveLabs';
import {
  CircularMotionLab,
  ProjectileLabCanvas,
  RoadBankingLab,
  ScrewGaugeLab,
  VectorRainLab,
  VectorRiverLab,
  VernierCalipersLab,
  WellPumpLab,
} from './labs/MechanicsLabs';
import {
  CollisionLab,
  DewPointLab,
  GravityDepthLab,
  MotionGraphsLab,
  ShmPhasorLab,
  SpringMassLab,
  StandingWaveLab,
  TorqueBalanceLab,
  VectorProductLab,
  ViscosityLab,
} from './labs/ExtendedHscLabs';

interface LabChapterSpec {
  number: number;
  code: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  subLabs?: { id: string; label: string }[];
}

const LAB_CHAPTERS: LabChapterSpec[] = [
  {
    number: 1,
    code: '০১',
    shortLabel: 'পরিমাপ ও ত্রুটি',
    title: 'ভার্নিয়ার ও স্ক্রু-গজ পরিমাপ ল্যাব',
    subtitle: 'ভার্নিয়ার ক্যালিপার্স এবং স্ক্রু-গজ (মাইক্রোমিটার) ব্যবহার করে নিখুঁত দৈর্ঘ্য ও ব্যাস পরিমাপের ইন্টারঅ্যাক্টিভ প্র্যাকটিস।',
    subLabs: [
      { id: 'vernier', label: 'ভার্নিয়ার ক্যালিপার্স' },
      { id: 'screw', label: 'স্ক্রু-গজ (মাইক্রোমিটার)' },
    ],
  },
  {
    number: 2,
    code: '০২',
    shortLabel: 'ভেক্টর',
    title: 'ভেক্টর লব্ধি, নদী-নৌকা ও আপেক্ষিক বেগ ল্যাব',
    subtitle: 'নদী পারাপার (নূন্যতম সময় ও দূরত্ব) এবং বৃষ্টি-মানুষের আপেক্ষিক বেগের ভেক্টর চিত্র বিশ্লেষণ।',
    subLabs: [
      { id: 'river', label: 'নদী-নৌকা পারাপার' },
      { id: 'rain', label: 'বৃষ্টি ও ছাতার কোণ' },
      { id: 'product', label: 'ডট ও ক্রস গুণন' },
    ],
  },
  {
    number: 3,
    code: '০৩',
    shortLabel: 'গতিবিদ্যা',
    title: 'প্রাসের গতিপথ, বৃত্তাকার গতি ও লেখচিত্র ল্যাব',
    subtitle: 'নিক্ষেপণ কোণ, সমবৃত্তাকার গতি এবং s−t ও v−t গতি লেখচিত্র বিশ্লেষণ।',
    subLabs: [
      { id: 'projectile', label: 'প্রাসের গতি (Projectile)' },
      { id: 'circular', label: 'সমবৃত্তাকার গতি' },
      { id: 'graphs', label: 'গতি লেখচিত্র (s-t, v-t)' },
    ],
  },
  {
    number: 4,
    code: '০৪',
    shortLabel: 'নিউটনীয়ান বলবিদ্যা',
    title: 'রাস্তার ব্যাংকিং, সংঘর্ষ ও টর্ক ল্যাব',
    subtitle: 'নিরাপদ বাঁক, ভরবেগের সংরক্ষণ (স্থিতিস্থাপক/অস্থিতিস্থাপক সংঘর্ষ) এবং ঘূর্ণন সাম্যাবস্থা।',
    subLabs: [
      { id: 'banking', label: 'রাস্তার ব্যাংকিং' },
      { id: 'collision', label: 'সংঘর্ষ ও ভরবেগ' },
      { id: 'torque', label: 'টর্ক ও সাম্যাবস্থা' },
    ],
  },
  {
    number: 5,
    code: '০৫',
    shortLabel: 'কাজ, শক্তি ও ক্ষমতা',
    title: 'কুয়া পাম্প ও স্প্রিং শক্তি ল্যাব',
    subtitle: 'পানির স্তর, পাম্পের কর্মদক্ষতা এবং স্প্রিংয়ের হুকের সূত্র ও শক্তি সংরক্ষণ।',
    subLabs: [
      { id: 'well', label: 'কুয়া ও পাম্প দক্ষতা' },
      { id: 'spring', label: 'স্প্রিং ও হুকের সূত্র' },
    ],
  },
  {
    number: 6,
    code: '০৬',
    shortLabel: 'মহাকর্ষ ও অভিকর্ষ',
    title: 'উপগ্রহ কক্ষপথ ও অভিকর্ষ প্রোফাইল ল্যাব',
    subtitle: 'কক্ষীয় বেগ, মুক্তিবেগ এবং ভূপৃষ্ঠের ভেতরে-বাইরে g এর পরিবর্তন লেখচিত্র।',
    subLabs: [
      { id: 'orbit', label: 'উপগ্রহ ও মুক্তিবেগ' },
      { id: 'depth', label: 'ভেতরে ও উচ্চতায় g' },
    ],
  },
  {
    number: 7,
    code: '০৭',
    shortLabel: 'গাঠনিক ধর্ম',
    title: 'ইয়ং গুণাঙ্ক, কৈশিক নল ও সান্দ্রতা ল্যাব',
    subtitle: 'তারের প্রসারণ, কৈশিক উত্থান এবং স্টোকসের সূত্র ও প্রান্তিক বেগ নির্ণয়।',
    subLabs: [
      { id: 'young', label: 'ইয়ং গুণাঙ্ক' },
      { id: 'capillary', label: 'কৈশিক নল (পৃষ্ঠটান)' },
      { id: 'viscosity', label: 'সান্দ্রতা ও প্রান্তিক বেগ' },
    ],
  },
  {
    number: 8,
    code: '০৮',
    shortLabel: 'পর্যায়বৃত্ত গতি',
    title: 'সরল দোলক ও SHM ফেজর ল্যাব',
    subtitle: 'সরল দোলকের শক্তি রূপান্তর এবং বৃত্তাকার ফেজর থেকে সাইন তরঙ্গের সম্পর্ক।',
    subLabs: [
      { id: 'pendulum', label: 'সরল দোলক' },
      { id: 'phasor', label: 'SHM ফেজর ও তরঙ্গ' },
    ],
  },
  {
    number: 9,
    code: '০৯',
    shortLabel: 'তরঙ্গ',
    title: 'বিট, ডপলার ক্রিয়া ও অর্গান পাইপ ল্যাব',
    subtitle: 'শব্দের বিট, ডপলার কম্পাঙ্ক পরিবর্তন এবং স্থির তরঙ্গ ও অর্গান পাইপ হারমোনিক।',
    subLabs: [
      { id: 'beats', label: 'শব্দের বিট (Beats)' },
      { id: 'doppler', label: 'ডপলার ক্রিয়া (Doppler)' },
      { id: 'standing', label: 'স্থির তরঙ্গ ও অর্গান পাইপ' },
    ],
  },
  {
    number: 10,
    code: '১০',
    shortLabel: 'আদর্শ গ্যাস',
    title: 'আদর্শ গ্যাস, শিশিরাঙ্ক ও আর্দ্রতা ল্যাব',
    subtitle: 'গ্যাসের গতিতত্ত্ব (PV = nRT) এবং শিশিরাঙ্ক ও আপেক্ষিক আর্দ্রতা বিশ্লেষণ।',
    subLabs: [
      { id: 'gas', label: 'আদর্শ গ্যাস (PV=nRT)' },
      { id: 'dew', label: 'শিশিরাঙ্ক ও আর্দ্রতা' },
    ],
  },
];

export interface LabPageProps {
  initialTarget?: { chapter: number; preset?: 'default' | 'neymar'; seq: number } | null;
  onBackHome?: () => void;
}

export function ProjectileLab({ initialTarget, onBackHome }: LabPageProps) {
  const [activeChapter, setActiveChapter] = useState<number>(initialTarget?.chapter ?? 3);
  const [activeSubLab, setActiveSubLab] = useState<string>(() => {
    const spec = LAB_CHAPTERS.find((c) => c.number === (initialTarget?.chapter ?? 3));
    return spec?.subLabs?.[0]?.id ?? 'projectile';
  });
  const [ch3Preset, setCh3Preset] = useState<'default' | 'neymar'>(initialTarget?.preset ?? 'default');

  useEffect(() => {
    if (!initialTarget) return;
    setActiveChapter(initialTarget.chapter);
    const spec = LAB_CHAPTERS.find((c) => c.number === initialTarget.chapter);
    if (spec?.subLabs && spec.subLabs.length > 0) {
      setActiveSubLab(spec.subLabs[0].id);
    }
    setCh3Preset(initialTarget.preset ?? 'default');
  }, [initialTarget?.seq, initialTarget?.chapter, initialTarget?.preset]);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ chapter?: number; preset?: 'default' | 'neymar' }>;
      if (typeof custom.detail?.chapter === 'number') {
        setActiveChapter(custom.detail.chapter);
        const spec = LAB_CHAPTERS.find((c) => c.number === custom.detail?.chapter);
        if (spec?.subLabs && spec.subLabs.length > 0) {
          setActiveSubLab(spec.subLabs[0].id);
        }
      }
      if (custom.detail?.preset) {
        setCh3Preset(custom.detail.preset);
      }
    };
    window.addEventListener('select-physics-lab-chapter', handler);
    return () => window.removeEventListener('select-physics-lab-chapter', handler);
  }, []);

  const current = LAB_CHAPTERS.find((c) => c.number === activeChapter) ?? LAB_CHAPTERS[2];

  return (
    <main className="min-h-[calc(100vh-140px)] bg-[#160E14] bg-[radial-gradient(ellipse_75%_40%_at_50%_0%,rgba(251,113,133,0.095),transparent_72%)]">
      <section id="physics-lab" className="py-8 sm:py-12">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-7">
            <div>
              <p className="text-xs font-medium text-amber-300 tracking-wide mb-1.5">
                ওয়াসিম স্যার ইন্টারঅ্যাক্টিভ ফিজিক্স ল্যাব · ১০ অধ্যায় · ২৫টি সিমুলেশন
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-50 text-balance">
                {current.title}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mt-1.5">
                {current.subtitle}
              </p>
            </div>

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#181E2C] border border-[#2E384E] hover:border-amber-400/70 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>হোমপেজ</span>
              </button>
            )}
          </div>

          {/* Chapter Selection Bar */}
          <div
            role="tablist"
            aria-label="পদার্থবিজ্ঞান ১ম পত্রের ১০টি অধ্যায়ের ল্যাব"
            className="flex lg:grid lg:grid-cols-5 gap-2 overflow-x-auto pb-2 lg:pb-0 mb-4"
          >
            {LAB_CHAPTERS.map((chap) => {
              const isActive = chap.number === activeChapter;
              return (
                <button
                  key={chap.number}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveChapter(chap.number);
                    if (chap.number !== 3) setCh3Preset('default');
                    if (chap.subLabs && chap.subLabs.length > 0) {
                      setActiveSubLab(chap.subLabs[0].id);
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 text-left text-xs rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 lg:shrink ${
                    isActive
                      ? 'bg-rose-400 border-rose-300 text-[#160E14] font-semibold'
                      : 'bg-[#1F151C] border-[#3D2535] text-rose-100/85 hover:border-rose-400/60 hover:text-white'
                  }`}
                >
                  <span className={`font-mono tabular-nums shrink-0 ${isActive ? 'text-[#160E14] font-bold' : 'text-rose-300'}`}>
                    অধ্যায় {chap.number}:
                  </span>
                  <span className="truncate">{chap.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Lab Concept Tabs if applicable */}
          {current.subLabs && current.subLabs.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-4 bg-[#1F151C] p-1.5 rounded-lg border border-[#3D2535]">
              <span className="text-xs text-rose-200/75 px-2 font-medium shrink-0">কনসেপ্ট সিলেক্টর:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {current.subLabs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveSubLab(sub.id)}
                    className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      activeSubLab === sub.id
                        ? 'bg-rose-400 text-[#160E14] font-semibold shadow-sm'
                        : 'text-rose-100/85 hover:text-white bg-[#160E14]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {renderChapterLab(activeChapter, activeSubLab, ch3Preset)}
        </div>
      </section>
    </main>
  );
}

function renderChapterLab(
  chapterNumber: number,
  activeSubLab: string,
  ch3Preset: 'default' | 'neymar' = 'default',
) {
  switch (chapterNumber) {
    case 1:
      return activeSubLab === 'screw' ? <ScrewGaugeLab /> : <VernierCalipersLab />;
    case 2:
      if (activeSubLab === 'rain') return <VectorRainLab />;
      if (activeSubLab === 'product') return <VectorProductLab />;
      return <VectorRiverLab />;
    case 3:
      if (activeSubLab === 'circular') return <CircularMotionLab />;
      if (activeSubLab === 'graphs') return <MotionGraphsLab />;
      return <ProjectileLabCanvas initialPreset={ch3Preset} />;
    case 4:
      if (activeSubLab === 'collision') return <CollisionLab />;
      if (activeSubLab === 'torque') return <TorqueBalanceLab />;
      return <RoadBankingLab />;
    case 5:
      return activeSubLab === 'spring' ? <SpringMassLab /> : <WellPumpLab />;
    case 6:
      return activeSubLab === 'depth' ? <GravityDepthLab /> : <GravityOrbitLab />;
    case 7:
      if (activeSubLab === 'capillary') return <CapillaryRiseLab />;
      if (activeSubLab === 'viscosity') return <ViscosityLab />;
      return <YoungModulusLab />;
    case 8:
      return activeSubLab === 'phasor' ? <ShmPhasorLab /> : <PendulumShmLab />;
    case 9:
      if (activeSubLab === 'doppler') return <DopplerEffectLab />;
      if (activeSubLab === 'standing') return <StandingWaveLab />;
      return <WaveBeatsLab />;
    case 10:
      return activeSubLab === 'dew' ? <DewPointLab /> : <IdealGasLab />;
    default:
      return <ProjectileLabCanvas initialPreset={ch3Preset} />;
  }
}

export function ChapterEmbeddedLab({ chapterNumber }: { chapterNumber: number }) {
  const spec = LAB_CHAPTERS.find((c) => c.number === chapterNumber) ?? LAB_CHAPTERS[2];
  const [activeSubLab, setActiveSubLab] = useState<string>(spec.subLabs?.[0]?.id ?? '');
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const nextSpec = LAB_CHAPTERS.find((c) => c.number === chapterNumber);
    setActiveSubLab(nextSpec?.subLabs?.[0]?.id ?? '');
  }, [chapterNumber]);

  return (
    <div className="bg-[#181C24] border border-[#262B36] rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-purple-300 mb-1">
            অধ্যায় {spec.code} · এই ক্লাসের ফিজিক্স ল্যাব
          </p>
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-100">
            {spec.title}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{spec.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#2E3442] bg-[#111318] text-slate-200 hover:border-white/50 hover:text-white transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          {isOpen ? 'ল্যাব সংক্ষিপ্ত করো' : 'ফিজিক্স ল্যাব খোলো'}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-3">
          {spec.subLabs && spec.subLabs.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 bg-[#111318] p-1.5 rounded-lg border border-[#262B36]">
              <span className="text-xs text-slate-400 px-2 font-medium shrink-0">কনসেপ্ট সিলেক্টর:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {spec.subLabs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setActiveSubLab(sub.id)}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      activeSubLab === sub.id
                        ? 'bg-sky-400 text-[#0C0E13] font-semibold'
                        : 'text-slate-300 hover:text-white bg-[#181C24]'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {renderChapterLab(spec.number, activeSubLab)}
        </div>
      )}
    </div>
  );
}
