'use client';

import { TypewriterEffectSmooth } from '@/components/ui/typewriter-effect';

export function TypewriterEffectSmoothDemo() {
  const words = [
    {
      text: 'Build',
      className: 'text-white',
    },
    {
      text: 'Your',
      className: 'text-indigo-200',
    },
    {
      text: 'Own',
      className: 'text-violet-200',
    },
    {
      text: 'Time',
      className: 'bg-gradient-to-r from-cyan-300 via-indigo-200 to-fuchsia-200 bg-clip-text text-transparent',
    },
  ];

  return (
    <div className="flex h-[16rem] flex-col items-center justify-center">
      <p className="text-xs text-slate-300 sm:text-sm">Shape a schedule that moves with your day</p>
      <TypewriterEffectSmooth
        words={words}
        className="my-4"
        cursorClassName="bg-cyan-300"
      />
      <div className="flex flex-col gap-3 md:flex-row md:gap-4">
        <button className="h-10 w-40 rounded-xl border border-white/20 bg-slate-950/60 text-sm text-white shadow-lg shadow-slate-950/20 backdrop-blur-md">
          Plan with ease
        </button>
        <button className="h-10 w-40 rounded-xl border border-indigo-300/30 bg-gradient-to-r from-indigo-500/20 to-fuchsia-500/20 text-sm text-indigo-50 backdrop-blur-md">
          Stay in sync
        </button>
      </div>
    </div>
  );
}
