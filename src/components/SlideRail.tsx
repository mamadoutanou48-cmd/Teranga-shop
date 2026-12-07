import React from 'react';
import { useActiveSection } from '../hooks/useMotion';

const SLIDES = [
  { id: 'top', num: '01', label: 'Ouverture' },
  { id: 'marque', num: '02', label: 'La marque' },
  { id: 'collection', num: '03', label: 'Collection' },
  { id: 'commander', num: '04', label: 'Commander' },
] as const;

/**
 * Repère vertical discret pour naviguer entre les 4 slides plein écran sur grand écran.
 */
export const SlideRail: React.FC = () => {
  const activeSection = useActiveSection(['top', 'marque', 'collection', 'commander']);

  return (
    <nav
      aria-label="Progression des sections"
      className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-3"
    >
      {SLIDES.map((slide) => {
        const isActive = activeSection === slide.id;
        return (
          <a
            key={slide.id}
            href={`#${slide.id}`}
            aria-label={`${slide.num} — ${slide.label}`}
            aria-current={isActive ? 'true' : undefined}
            className={`group flex items-center gap-2.5 py-1 text-[11px] font-medium tabular-nums tracking-[0.16em] transition-colors duration-200 ${
              isActive
                ? 'text-[var(--brand-accent)]'
                : 'text-[var(--surface-fg-subtle)] hover:text-[var(--surface-fg)]'
            }`}
          >
            <span
              className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 uppercase text-[10px] ${
                isActive ? 'opacity-100' : ''
              }`}
            >
              {slide.label}
            </span>
            <span
              aria-hidden="true"
              className={`h-px transition-all duration-200 ${
                isActive
                  ? 'w-5 bg-[var(--brand-accent)]'
                  : 'w-2.5 bg-[var(--surface-border-strong)] group-hover:w-4 group-hover:bg-[var(--surface-fg)]'
              }`}
            />
            <span>{slide.num}</span>
          </a>
        );
      })}
    </nav>
  );
};
