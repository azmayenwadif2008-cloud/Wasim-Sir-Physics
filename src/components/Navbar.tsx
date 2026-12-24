import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Atom,
  Award,
  Bell,
  BookOpen,
  Home,
  Images,
  ShieldCheck,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { backgroundTune } from '../lib/backgroundTune';
import type { ShowcasePageId } from './LandingShowcase';
import { PWAInstallButton } from './PWAControls';

export type AppPageId = ShowcasePageId | 'portal';

interface NavbarProps {
  activePage: AppPageId;
  activePanelRole?: 'student' | 'admin';
  onNavigatePage: (page: AppPageId, role?: 'student' | 'admin') => void;
}

const SECTION_TABS: {
  id: ShowcasePageId;
  label: string;
  icon: typeof Home;
  activeClass: string;
  idleClass: string;
  iconIdleClass: string;
}[] = [
  {
    id: 'home',
    label: 'হোম',
    icon: Home,
    activeClass: 'bg-[#CBD5E1] text-[#111318] border-[#E2E8F0] shadow-sm',
    idleClass:
      'bg-[#181C24] text-[#CBD5E1] border-[#2A303D] hover:bg-[#1F2430] hover:border-[#CBD5E1]/60 hover:text-[#E2E8F0]',
    iconIdleClass: 'text-[#CBD5E1]',
  },
  {
    id: 'instructor',
    label: 'ইন্সট্রাক্টর',
    icon: Award,
    activeClass: 'bg-amber-400 text-[#14110C] border-amber-300 shadow-sm',
    idleClass:
      'bg-[#181C24] text-amber-200 border-[#2A303D] hover:bg-[#1F2430] hover:border-amber-400/60',
    iconIdleClass: 'text-amber-300',
  },
  {
    id: 'campus-gallery',
    label: 'গ্যালারি',
    icon: Images,
    activeClass: 'bg-sky-400 text-[#091017] border-sky-300 shadow-sm',
    idleClass:
      'bg-[#181C24] text-sky-200 border-[#2A303D] hover:bg-[#1F2430] hover:border-sky-400/60',
    iconIdleClass: 'text-sky-400',
  },
  {
    id: 'notices',
    label: 'নোটিশ',
    icon: Bell,
    activeClass: 'bg-emerald-400 text-[#08120E] border-emerald-300 shadow-sm',
    idleClass:
      'bg-[#181C24] text-emerald-200 border-[#2A303D] hover:bg-[#1F2430] hover:border-emerald-400/60',
    iconIdleClass: 'text-emerald-400',
  },
  {
    id: 'curriculum',
    label: 'পাঠ্যক্রম',
    icon: BookOpen,
    activeClass: 'bg-violet-500 text-white border-violet-400 shadow-sm',
    idleClass:
      'bg-[#181C24] text-violet-200 border-[#2A303D] hover:bg-[#1F2430] hover:border-violet-400/60',
    iconIdleClass: 'text-violet-300',
  },
  {
    id: 'physics-lab',
    label: 'ফিজিক্স ল্যাব',
    icon: Atom,
    activeClass: 'bg-rose-400 text-[#160E14] border-rose-300 shadow-sm',
    idleClass:
      'bg-[#181C24] text-rose-200 border-[#2A303D] hover:bg-[#1F2430] hover:border-rose-400/60',
    iconIdleClass: 'text-rose-300',
  },
];

export function Navbar({
  activePage,
  activePanelRole = 'student',
  onNavigatePage,
}: NavbarProps) {
  const [audioActive, setAudioActive] = useState(() => backgroundTune.getIsPlaying());
  const [autoplayBlocked, setAutoplayBlocked] = useState(() =>
    backgroundTune.getIsAutoplayBlocked(),
  );

  useEffect(() => {
    const unsubPlay = backgroundTune.subscribe(setAudioActive);
    const unsubBlock = backgroundTune.subscribeBlockState(setAutoplayBlocked);
    return () => {
      unsubPlay();
      unsubBlock();
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-[#080204]/95 border-b border-[#2C0B12]">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigatePage('home')}
          className="font-display text-[13px] sm:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 cursor-pointer hover:text-red-400 transition-colors"
        >
          ওয়াসিম স্যার ফিজিক্স
        </button>

        {/* Zone 3: Install App + Sound toggle + Separate Student Panel / Admin Panel corner buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <PWAInstallButton />
          {activePage !== 'portal' && (
            <button
              type="button"
              onClick={() => backgroundTune.toggle()}
              title={audioActive ? 'মিউজিক বন্ধ করো' : 'মিউজিক চালু করো'}
              aria-label={audioActive ? 'মিউজিক বন্ধ করো' : 'মিউজিক চালু করো'}
              className={`inline-flex items-center justify-center gap-1 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                autoplayBlocked && !audioActive
                  ? 'px-2 py-1.5 text-[10px] sm:text-[11px] font-semibold border-red-400/80 bg-red-600/25 text-red-100 animate-pulse hover:bg-red-600/40'
                  : 'p-1.5 sm:p-2 text-xs font-semibold border-[#3B121B] bg-[#14060A] text-slate-200 hover:border-red-400 hover:text-white'
              }`}
            >
              {audioActive ? (
                <Volume2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-red-300 shrink-0" />
                  {autoplayBlocked && <span className="hidden sm:inline">সাউন্ড</span>}
                </>
              )}
            </button>
          )}
          {activePage === 'portal' && (
            <button
              type="button"
              onClick={() => onNavigatePage('home')}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-slate-100 bg-[#14060A] border border-[#3B121B] rounded-lg hover:border-white/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">হোম</span>
              <span className="hidden sm:inline">হোমপেজ</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigatePage('portal', 'student')}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'portal' && activePanelRole === 'student'
                ? 'text-white bg-purple-500 ring-2 ring-pink-300/80'
                : 'text-white bg-purple-600 hover:bg-purple-500'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">স্টুডেন্ট</span>
            <span className="hidden sm:inline">স্টুডেন্ট প্যানেল</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigatePage('portal', 'admin')}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'portal' && activePanelRole === 'admin'
                ? 'text-slate-950 bg-sky-300 ring-2 ring-sky-200/80'
                : 'text-slate-950 bg-sky-400 hover:bg-sky-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">অ্যাডমিন</span>
            <span className="hidden sm:inline">অ্যাডমিন প্যানেল</span>
          </button>
        </div>
      </div>

      {/* Color-Coded Dedicated Page Tabs */}
      {activePage !== 'portal' && (
        <nav
          aria-label="পেজ নেভিগেশন ট্যাব"
          className="border-t border-[#2C0B12] bg-[#0B0305]"
        >
          <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-2 sm:py-2.5 flex items-center sm:justify-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
            {SECTION_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onNavigatePage(tab.id)}
                  className={`inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? tab.activeClass : tab.idleClass
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                      isActive ? 'text-current' : tab.iconIdleClass
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
