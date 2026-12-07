import React, { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/useMotion';

interface IntroOverlayProps {
  onComplete: () => void;
}

const INTRO_SESSION_KEY = 'teranga-intro-seen';

/**
 * Intro de chargement : l'arche du logo se trace en <= 1,2 s,
 * puis fondu vers le site. N'apparaît qu'une seule fois par visite.
 */
export const IntroOverlay: React.FC<IntroOverlayProps> = ({ onComplete }) => {
  const reducedMotion = usePrefersReducedMotion();

  const [shouldShow, setShouldShow] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!shouldShow || reducedMotion) {
      if (shouldShow) {
        setShouldShow(false);
        try {
          window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
        } catch {
          // Ignore storage issues
        }
      }
      onComplete();
      return;
    }

    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage issues
    }

    // Tracé complet en ~900 ms, puis fondu vers le site à 950 ms (total ~1,2 s)
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 900);

    const endTimer = window.setTimeout(() => {
      setShouldShow(false);
      onComplete();
    }, 1200);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [shouldShow, reducedMotion, onComplete]);

  if (!shouldShow) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--surface-bg)] text-[var(--surface-fg)] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <svg
        viewBox="0 0 56 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-14 h-16 sm:w-16 sm:h-20"
      >
        <path
          d="M4 64V28C4 14.7452 14.7452 4 28 4C41.2548 4 52 14.7452 52 28V64"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="square"
          className="animate-arch-draw"
        />
        <path
          d="M17 27H39M28 27V56"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="square"
          className="animate-t-draw"
        />
      </svg>
    </div>
  );
};
