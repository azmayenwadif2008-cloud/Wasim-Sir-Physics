import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingShowcase, type ShowcasePageId } from './components/LandingShowcase';
import { Navbar, type AppPageId } from './components/Navbar';
import { PortalProvider } from './context/PortalContext';
import { backgroundTune } from './lib/backgroundTune';

const CampusGallery = lazy(() =>
  import('./components/CampusGallery').then((m) => ({ default: m.CampusGallery })),
);
const ProjectileLab = lazy(() =>
  import('./components/ProjectileLab').then((m) => ({ default: m.ProjectileLab })),
);
const CurriculumPage = lazy(() =>
  import('./components/ShowcasePages').then((m) => ({ default: m.CurriculumPage })),
);
const InstructorPage = lazy(() =>
  import('./components/ShowcasePages').then((m) => ({ default: m.InstructorPage })),
);
const NoticesPage = lazy(() =>
  import('./components/ShowcasePages').then((m) => ({ default: m.NoticesPage })),
);
const StudentPortal = lazy(() =>
  import('./components/StudentPortal').then((m) => ({ default: m.StudentPortal })),
);

const VALID_PAGES = new Set<AppPageId>([
  'home',
  'instructor',
  'campus-gallery',
  'notices',
  'curriculum',
  'physics-lab',
  'portal',
]);

const PORTAL_ROLE_STORAGE_KEY = 'wsp_active_panel_role';

function readStoredPortalRole(): 'student' | 'admin' {
  if (typeof window === 'undefined') return 'student';
  try {
    return window.localStorage.getItem(PORTAL_ROLE_STORAGE_KEY) === 'admin' ? 'admin' : 'student';
  } catch {
    return 'student';
  }
}

function writeStoredPortalRole(role: 'student' | 'admin') {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PORTAL_ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage unavailability
  }
}

function readInitialPageFromUrl(): AppPageId {
  if (typeof window === 'undefined') return 'home';
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'resetPassword' && Boolean(params.get('oobCode'))) {
    return 'portal';
  }
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'admin') return 'portal';
  return VALID_PAGES.has(hash as AppPageId) ? (hash as AppPageId) : 'home';
}

function readInitialPortalRoleFromUrl(): 'student' | 'admin' {
  if (typeof window === 'undefined') return 'student';
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'resetPassword' && Boolean(params.get('oobCode'))) {
    return 'student';
  }
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === 'admin') return 'admin';
  if (hash === 'portal') return readStoredPortalRole();
  return readStoredPortalRole();
}

function PortalShell() {
  const [activePage, setActivePage] = useState<AppPageId>(readInitialPageFromUrl);
  const [preselectedClassId, setPreselectedClassId] = useState<string | null>(null);
  const [galleryItemId, setGalleryItemId] = useState<string | null>(null);
  const [labTarget, setLabTarget] = useState<{
    chapter: number;
    preset?: 'default' | 'neymar';
    seq: number;
  } | null>(null);

  const [authRoleRequest, setAuthRoleRequest] = useState<{
    role: 'student' | 'admin';
    seq: number;
  }>(() => ({ role: readInitialPortalRoleFromUrl(), seq: 0 }));

  useEffect(() => {
    const onHashChange = () => {
      const rawHash = window.location.hash.replace(/^#/, '');
      if (rawHash === 'admin') {
        writeStoredPortalRole('admin');
        setAuthRoleRequest((prev) => ({ role: 'admin', seq: prev.seq + 1 }));
        setActivePage('portal');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (rawHash === 'portal') {
        writeStoredPortalRole('student');
        setAuthRoleRequest((prev) => ({ role: 'student', seq: prev.seq + 1 }));
        setActivePage('portal');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const next = rawHash as AppPageId;
      if (VALID_PAGES.has(next)) {
        setActivePage(next);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (!window.location.hash) {
        setActivePage('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global background music starts immediately on site/animation open (pauses inside lecture portal)
  useEffect(() => {
    if (activePage === 'portal') {
      backgroundTune.stop();
      return;
    }

    if (!document.hidden && !backgroundTune.getIsUserMuted()) {
      backgroundTune.initContext();
      backgroundTune.start();
    }

    const events = [
      'click',
      'pointerdown',
      'touchstart',
      'touchend',
      'keydown',
      'wheel',
    ] as const;

    const detach = () => {
      events.forEach((ev) => document.removeEventListener(ev, unlockOnGesture, true));
    };

    const unlockOnGesture = () => {
      if (document.hidden || backgroundTune.getIsUserMuted()) return;
      backgroundTune.initContext();
      backgroundTune.start();
      window.setTimeout(() => {
        if (backgroundTune.isAudioAudibleNow() && backgroundTune.isContextRunning()) {
          detach();
        }
      }, 180);
    };

    if (!backgroundTune.isAudioAudibleNow() && !backgroundTune.getIsUserMuted()) {
      events.forEach((ev) =>
        document.addEventListener(ev, unlockOnGesture, { capture: true, passive: true }),
      );
    }

    const onVisible = () => {
      if (!document.hidden && !backgroundTune.getIsUserMuted()) {
        backgroundTune.start();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      detach();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activePage]);

  const syncUrlHash = useCallback((page: AppPageId, roleOverride?: 'student' | 'admin') => {
    if (typeof window === 'undefined') return;
    let targetHash = '';
    if (page === 'portal') {
      const effectiveRole = roleOverride ?? readStoredPortalRole();
      targetHash = effectiveRole === 'admin' ? '#admin' : '#portal';
    } else if (page !== 'home') {
      targetHash = `#${page}`;
    }
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash || window.location.pathname + window.location.search);
    }
  }, []);

  const handleNavigatePage = useCallback(
    (page: AppPageId, role?: 'student' | 'admin') => {
      const nextRole = page === 'portal' ? (role ?? readStoredPortalRole()) : undefined;
      if (page === 'portal' && nextRole) {
        writeStoredPortalRole(nextRole);
        setPreselectedClassId(null);
        setAuthRoleRequest((prev) => ({ role: nextRole, seq: prev.seq + 1 }));
      }
      setActivePage(page);
      syncUrlHash(page, nextRole);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncUrlHash],
  );

  const handleOpenPortal = useCallback(
    (classId?: string, role: 'student' | 'admin' = 'student') => {
      writeStoredPortalRole(role);
      setPreselectedClassId(classId ?? null);
      setAuthRoleRequest((prev) => ({ role, seq: prev.seq + 1 }));
      setActivePage('portal');
      syncUrlHash('portal', role);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncUrlHash],
  );

  const handlePortalModeSync = useCallback(
    (role: 'student' | 'admin') => {
      writeStoredPortalRole(role);
      setAuthRoleRequest((prev) => (prev.role === role ? prev : { role, seq: prev.seq }));
      syncUrlHash('portal', role);
    },
    [syncUrlHash],
  );

  const handleOpenShowcasePage = useCallback(
    (page: ShowcasePageId, options?: { galleryItemId?: string }) => {
      if (options?.galleryItemId) {
        setGalleryItemId(options.galleryItemId);
      }
      setActivePage(page);
      syncUrlHash(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncUrlHash],
  );

  const handleOpenLab = useCallback(
    (chapter: number, preset: 'default' | 'neymar' = 'default') => {
      setLabTarget((prev) => ({ chapter, preset, seq: (prev?.seq ?? 0) + 1 }));
      setActivePage('physics-lab');
      syncUrlHash('physics-lab');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncUrlHash],
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#060103] text-[#F3F4F6]">
      <Navbar
        activePage={activePage}
        activePanelRole={authRoleRequest.role}
        onNavigatePage={handleNavigatePage}
      />

      <div className="flex-1">
        {activePage === 'home' && (
          <LandingShowcase onOpenPortal={handleOpenPortal} onOpenPage={handleOpenShowcasePage} />
        )}
        <Suspense fallback={<div className="min-h-[65vh] bg-[#060103]" aria-busy="true" />}>
          {activePage === 'instructor' && (
            <InstructorPage
              onBackHome={() => handleNavigatePage('home')}
              onOpenPortal={handleOpenPortal}
            />
          )}
          {activePage === 'campus-gallery' && (
            <CampusGallery
              initialItemId={galleryItemId}
              onBackHome={() => handleNavigatePage('home')}
              onOpenLab={handleOpenLab}
            />
          )}
          {activePage === 'notices' && (
            <NoticesPage
              onBackHome={() => handleNavigatePage('home')}
              onOpenPortal={handleOpenPortal}
            />
          )}
          {activePage === 'curriculum' && (
            <CurriculumPage
              onBackHome={() => handleNavigatePage('home')}
              onOpenPortal={handleOpenPortal}
              onOpenLab={handleOpenLab}
            />
          )}
          {activePage === 'physics-lab' && (
            <ProjectileLab
              initialTarget={labTarget}
              onBackHome={() => handleNavigatePage('home')}
            />
          )}
          {activePage === 'portal' && (
            <StudentPortal
              preselectedClassId={preselectedClassId}
              authRoleRequest={authRoleRequest}
              onPanelModeChange={handlePortalModeSync}
            />
          )}
        </Suspense>
      </div>

      <footer className="relative z-10 border-t border-[#2C0B12] bg-[#070204]">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="space-y-1">
            <div>
              <span className="font-display font-semibold text-pink-200">
                ওয়াসিম স্যার ফিজিক্স (Wasim Sir Physics)
              </span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>চট্টগ্রামের পদার্থবিজ্ঞানের বৃহত্তম কম্পিটিটিভ প্ল্যাটফর্ম · সকল HSC ব্যাচ (HSC &apos;২৮ দিয়ে শুরু)</span>
            </div>
            <div className="text-[11px] text-slate-500">
              মতিটাওয়ার ৫ম তলা, চকবাজার, চট্টগ্রাম · ওয়াসিম স্যার: +880 1883-600827 · হেল্পলাইন: +880 1600-653568 (কল ও WhatsApp) · © ২০২৬ সর্বস্বত্ব সংরক্ষিত
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 shrink-0">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="text-slate-400">০১৮৮৩-৬০০৮২৭:</span>
              <a
                href="tel:+8801883600827"
                className="text-[#CBD5E1] font-medium hover:text-[#E2E8F0] transition-colors"
              >
                কল
              </a>
              <span className="text-slate-600">/</span>
              <a
                href="https://wa.me/8801883600827"
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-400 hover:text-green-300 transition-colors"
              >
                WhatsApp
              </a>
            </span>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="text-slate-400">০১৬০০-৬৫৩৫৬৮:</span>
              <a
                href="tel:+8801600653568"
                className="text-[#CBD5E1] font-medium hover:text-[#E2E8F0] transition-colors"
              >
                কল
              </a>
              <span className="text-slate-600">/</span>
              <a
                href="https://wa.me/8801600653568"
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-400 hover:text-green-300 transition-colors"
              >
                WhatsApp
              </a>
            </span>
            <a
              href="https://www.facebook.com/share/151mRVatzWN/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap"
            >
              Facebook Page
            </a>
            <button
              type="button"
              onClick={() => handleNavigatePage('notices')}
              className="text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer"
            >
              নোটিশ
            </button>
            <button
              type="button"
              onClick={() => handleNavigatePage('curriculum')}
              className="text-violet-300 hover:text-violet-200 transition-colors cursor-pointer"
            >
              পাঠ্যক্রম
            </button>
            <button
              type="button"
              onClick={() => handleOpenPortal(undefined, 'student')}
              className="text-pink-300 hover:text-pink-200 transition-colors cursor-pointer"
            >
              স্টুডেন্ট রেজিস্ট্রেশন / লগইন
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalProvider>
        <PortalShell />
      </PortalProvider>
    </ErrorBoundary>
  );
}
