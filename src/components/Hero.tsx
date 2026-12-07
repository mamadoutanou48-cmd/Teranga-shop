import React, { useEffect, useRef } from 'react';
import { ArrowDownRight, Moon, Sun } from 'lucide-react';
import { usePrefersReducedMotion } from '../hooks/useMotion';

interface HeroProps {
  isDark: boolean;
  introReady: boolean;
  onToggleTheme: () => void;
  onSelectPullovers: () => void;
}

const BRAND_LETTERS = ['T', 'E', 'R', 'A', 'N', 'G', 'A'] as const;

/**
 * Slide 01 — Hero éditorial Split Image gauche / Typographie droite :
 * - Visuel lookbook Dakar grand cadre avec parallaxe subtil (<= 10 %)
 * - Mot TERANGA en Unbounded derrière un masque (60 ms de décalage)
 * - Signature Bodoni Moda italique + CTA accentué + bascule Clair/Sombre
 */
export const Hero: React.FC<HeroProps> = ({
  isDark,
  introReady,
  onToggleTheme,
  onSelectPullovers,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const imageParallaxRef = useRef<HTMLImageElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      if (imageParallaxRef.current) {
        imageParallaxRef.current.style.transform = 'translate3d(0, 0, 0) scale(1.04)';
      }
      return;
    }

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const section = sectionRef.current;
      const img = imageParallaxRef.current;
      if (!section || !img) return;

      const heroHeight = section.offsetHeight || 720;
      const scrollY = window.scrollY;
      const maxShift = Math.min(48, heroHeight * 0.08);
      const shift = Math.min(maxShift, Math.max(0, scrollY * 0.1));

      img.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0) scale(1.08)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const animateContent = introReady || reducedMotion;

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-labelledby="hero-title"
      className="teranga-slide relative flex flex-col justify-between border-b border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--surface-fg)] overflow-hidden teranga-color-surface"
    >
      {/* Barre éditoriale supérieure : ancrage Dakar + bascule Clair/Sombre */}
      <div className="teranga-container w-full px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs tracking-[0.18em] text-[var(--surface-fg-muted)]">
          <span className="font-semibold text-[var(--brand-accent)] tabular-nums">01</span>
          <span aria-hidden="true">/</span>
          <span>Dakar, Sénégal · Édition 01</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Passer en mode clair' : 'Passer en mode sombre'}
          className="teranga-radius-control inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs font-medium tracking-wide hover:border-[var(--surface-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mode clair</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mode sombre</span>
            </>
          )}
        </button>
      </div>

      {/* Corps split asymétrique : Lookbook à gauche, Manifeste Hero à droite */}
      <div className="teranga-container w-full px-4 sm:px-6 lg:px-10 py-8 sm:py-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Colonne gauche : Image lookbook plein cadre avec parallaxe et scrim mesuré */}
          <div
            style={{
              transitionDelay: reducedMotion ? '0ms' : '160ms',
            }}
            className={`lg:col-span-5 order-2 lg:order-1 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              animateContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="teranga-radius-card relative aspect-[4/5] lg:aspect-auto lg:h-full min-h-[340px] lg:min-h-[520px] max-h-[600px] w-full overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-elevated)]">
              <img
                ref={imageParallaxRef}
                src="/src/assets/images/pullover_teranga_noir_1796634139488.jpg"
                alt="Mannequin TERANGA portant le pull-over noir devant une architecture minérale à Dakar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center will-change-transform"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 text-xs text-[#F5F3EE]">
                <span>Pull-over 380 g/m² · Dakar</span>
                <span className="tabular-nums opacity-85">7 000 F CFA</span>
              </div>
            </div>
          </div>

          {/* Colonne droite : Arche + TERANGA + Signature + CTA */}
          <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-center">
            <div
              className={`mb-5 sm:mb-7 flex items-center gap-4 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                animateContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
              }`}
            >
              <svg
                viewBox="0 0 36 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-7 h-9 sm:w-8 sm:h-10 shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2 42V18C2 9.16344 9.16344 2 18 2C26.8366 2 34 9.16344 34 18V42"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M11 17H25M18 17V36"
                  stroke="var(--brand-accent)"
                  strokeWidth="2.2"
                />
              </svg>
              <span className="h-px w-14 sm:w-20 bg-[var(--brand-accent)]" aria-hidden="true" />
              <span className="text-xs font-medium tracking-[0.18em] uppercase text-[var(--surface-fg-muted)]">
                Vestiaire Dakar
              </span>
            </div>

            <h1
              id="hero-title"
              aria-label="TERANGA"
              className="font-display font-extrabold uppercase tracking-[-0.02em] leading-[0.94] text-[clamp(2.25rem,7.2vw,5.4rem)] text-balance"
            >
              <span className="inline-flex overflow-hidden" aria-hidden="true">
                {BRAND_LETTERS.map((letter, index) => (
                  <span
                    key={`${letter}-${index}`}
                    style={{
                      animationDelay: animateContent ? `${index * 60}ms` : '0ms',
                    }}
                    className={`inline-block ${
                      animateContent
                        ? 'animate-hero-letter'
                        : 'opacity-0 translate-y-full'
                    }`}
                  >
                    {letter}
                  </span>
                ))}
              </span>
            </h1>

            <div
              style={{
                transitionDelay: reducedMotion ? '0ms' : '360ms',
              }}
              className={`transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                animateContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
              }`}
            >
              <p className="font-signature text-2xl sm:text-4xl mt-4 sm:mt-5 tracking-wide text-[var(--surface-fg)]">
                L&apos;hospitalité se porte.
              </p>

              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[var(--surface-fg-muted)]">
                Des coupes nettes en coton épais dessinées à Dakar — T-shirts à 5 000 F CFA et pull-overs à 7 000 F CFA, commandés sans compte en moins d&apos;une minute.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#collection"
                  className="teranga-radius-control inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] bg-[var(--brand-accent)] text-[var(--accent-fg)] text-sm font-semibold tracking-wide transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <span>Découvrir la collection</span>
                  <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onSelectPullovers}
                  className="teranga-radius-control inline-flex items-center justify-center px-6 py-3.5 min-h-[48px] border border-[var(--surface-border-strong)] bg-transparent text-[var(--surface-fg)] text-sm font-medium tracking-wide hover:border-[var(--surface-fg)] hover:bg-[var(--surface-secondary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Voir les pull-overs
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ligne inférieure de respiration */}
      <div className="border-t border-[var(--surface-border)] bg-[var(--surface-secondary)]">
        <div className="teranga-container w-full px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs tracking-[0.14em] text-[var(--surface-fg-muted)]">
          <span>T-shirts · 5 000 F CFA</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>Pull-overs · 7 000 F CFA</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>Paiement Wave ou à la livraison</span>
        </div>
      </div>
    </section>
  );
};
