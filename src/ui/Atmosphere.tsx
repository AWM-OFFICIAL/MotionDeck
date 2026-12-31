/** Shared dark studio backdrop for Home and Welcome screens. */

import type { ReactNode } from 'react';

export function Atmosphere({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative flex h-full flex-col overflow-hidden bg-[var(--color-ink-950)] ${className}`}>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-white/[0.025] to-transparent"
        aria-hidden
      />
      <div className="relative z-[1] flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
