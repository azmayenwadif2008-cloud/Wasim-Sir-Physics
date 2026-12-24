import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="অ্যাপ ইনস্টল করো"
        aria-label="অ্যাপ ইনস্টল করো"
        className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold text-amber-100 bg-amber-600/25 border border-amber-400/60 hover:bg-amber-600/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-amber-300" />
        <span className="hidden md:inline">অ্যাপ ইনস্টল</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="আইফোনে অ্যাপ হিসেবে যুক্ত করো"
          aria-label="আইফোনে অ্যাপ হিসেবে যুক্ত করো"
          className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold text-amber-100 bg-amber-600/25 border border-amber-400/60 hover:bg-amber-600/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          <span className="hidden md:inline">অ্যাপ ইনস্টল</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl bg-[#11060A] border border-red-500/35 p-6 shadow-2xl text-slate-100">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-white">
                  iPhone / iPad-এ অ্যাপ ইনস্টল
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="বন্ধ করো"
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-200 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono text-amber-300 font-bold">১.</span>
                  <span>
                    Safari ব্রাউজারের নিচে <Share className="inline w-4 h-4 text-sky-400 mx-0.5" />{' '}
                    <strong>Share</strong> বাটনে ট্যাপ করো।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-amber-300 font-bold">২.</span>
                  <span>
                    নিচে স্ক্রোল করে <strong>Add to Home Screen</strong> নির্বাচন করো।
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono text-amber-300 font-bold">৩.</span>
                  <span>
                    উপরের ডানদিকে <strong>Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে চলে আসবে।
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-red-600 hover:bg-red-500 py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600/95 border border-amber-300/50 px-3.5 py-2 text-xs font-semibold text-white shadow-xl"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>অফলাইন মোড — সংরক্ষিত পেজ ও ল্যাব চালু আছে</span>
    </div>
  );
}
