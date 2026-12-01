import { useEffect, useState } from 'react';
import { feedback } from '@/utils/feedback';

/**
 * The yellow "New message!" sticky note on the corner of the TV. It stays while
 * there is unread mail and peels off once the letter has been read.
 */
export function PostItNote({ show, tvWidth, onOpen }: { show: boolean; tvWidth: number; onOpen: () => void }) {
  const [mounted, setMounted] = useState(show);
  useEffect(() => {
    if (show) {
      setMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setMounted(false), 650);
    return () => window.clearTimeout(timer);
  }, [show]);
  if (!mounted) return null;

  const size = Math.round(Math.min(96, Math.max(58, tvWidth * 0.2)));
  return (
    <button
      type="button"
      onClick={() => {
        feedback('pop');
        onOpen();
      }}
      aria-label="New message — tap to read"
      title="New message!"
      className={`absolute z-20 block origin-top-left ${show ? 'postit-stuck' : 'postit-peel pointer-events-none'}`}
      style={{ width: size, height: size, right: Math.round(tvWidth * 0.03), top: Math.round(tvWidth * 0.025) }}
    >
      <span
        className="relative flex h-full w-full flex-col items-center justify-center rounded-[2px] px-1 text-center font-hand font-bold leading-[0.95] text-[#3b2a4d] shadow-[0_7px_9px_-4px_rgb(0_0_0/0.6),0_1px_0_rgb(0_0_0/0.15)]"
        style={{
          fontSize: Math.round(size * 0.25),
          background: 'linear-gradient(180deg, #e8c92a 0, #ffec5c 14%, #ffe34a 70%, #f6d12c 100%)',
        }}
      >
        {/* sticky strip + the curl in the lower corner */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[16%] bg-gradient-to-b from-black/10 to-transparent" aria-hidden="true" />
        <span
          className="pointer-events-none absolute bottom-0 right-0 h-[22%] w-[22%]"
          style={{ background: 'linear-gradient(135deg, transparent 50%, rgb(0 0 0 / 0.16) 52%, #f2cf2b 62%)' }}
          aria-hidden="true"
        />
        <span>New</span>
        <span>message!</span>
        <span className="mt-0.5 text-[0.8em] leading-none text-[#e5336a]" aria-hidden="true">
          ♥
        </span>
      </span>
    </button>
  );
}
