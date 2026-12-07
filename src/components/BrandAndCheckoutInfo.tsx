import React, { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion, useRevealOnce } from '../hooks/useMotion';

const MANIFESTO_P1 =
  'À Dakar, la teranga ne s’annonce pas — elle se ressent dès le pas de la porte. Elle est dans la façon de recevoir, de prendre le temps et de rester juste dans chaque geste.';
const MANIFESTO_P2 =
  'TERANGA traduit cette hospitalité en un vestiaire essentiel : deux coupes franches, des teintes minérales et des matières choisies pour durer sous le soleil comme dans la brise du soir.';

const P1_WORDS = MANIFESTO_P1.split(' ');
const P2_WORDS = MANIFESTO_P2.split(' ');
const TOTAL_MANIFESTO_WORDS = P1_WORDS.length + P2_WORDS.length;

const CHECKOUT_ARGUMENTS = [
  {
    num: '01.',
    title: 'Commande par WhatsApp',
    body: 'Ajoutez vos pièces, indiquez votre quartier et validez : votre message prêt à envoyer s’ouvre directement dans WhatsApp.',
  },
  {
    num: '02.',
    title: 'Paiement Wave',
    body: 'Réglez rapidement via Wave après confirmation de disponibilité avec notre équipe à Dakar. Simple, net et sans frais cachés.',
  },
  {
    num: '03.',
    title: 'Paiement à la livraison',
    body: 'Vous préférez régler au livreur ? Payez en main propre à l’arrivée de votre commande partout à Dakar.',
  },
] as const;

/**
 * Slide 02 — La marque : manifeste éclairé mot par mot de 25 % à 100 % au défilement.
 */
export const BrandManifestoSection: React.FC = () => {
  const reducedMotion = usePrefersReducedMotion();
  const { ref: marqueHeaderRef, isVisible: marqueHeaderVisible } =
    useRevealOnce<HTMLDivElement>(0.15);

  const manifestoRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState<number>(reducedMotion ? 1 : 0);

  useEffect(() => {
    if (reducedMotion) {
      setScrollProgress(1);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const el = manifestoRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;

      const startY = vh * 0.85;
      const endY = vh * 0.25;
      const raw = (startY - rect.top) / (startY - endY);
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  const getWordOpacity = (globalIndex: number): number => {
    if (reducedMotion) return 1;
    const position = globalIndex / Math.max(1, TOTAL_MANIFESTO_WORDS - 1);
    const windowSize = 0.16;
    const local = (scrollProgress - position * (1 - windowSize)) / windowSize;
    const t = Math.max(0, Math.min(1, local));
    return 0.25 + t * 0.75;
  };

  return (
    <section
      id="marque"
      aria-labelledby="marque-title"
      className="teranga-slide teranga-section-pad flex items-center border-b border-[var(--surface-border)] bg-[var(--surface-secondary)] text-[var(--surface-fg)] teranga-color-surface"
    >
      <div className="teranga-container w-full px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div
            ref={marqueHeaderRef}
            className={`lg:col-span-5 transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              marqueHeaderVisible
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="flex items-center gap-3 text-xs tracking-[0.18em] text-[var(--surface-fg-muted)]">
              <span className="font-semibold text-[var(--brand-accent)] tabular-nums">02</span>
              <span aria-hidden="true">/</span>
              <span className="uppercase">La marque</span>
            </div>
            <h2
              id="marque-title"
              className="font-display font-extrabold text-[clamp(1.65rem,3.4vw,2.75rem)] tracking-[-0.02em] leading-[1.08] mt-3 text-balance"
            >
              L&apos;art d&apos;accueillir, cousu dans le coton.
            </h2>
            <p className="font-signature text-2xl sm:text-3xl mt-6 text-[var(--surface-fg)]">
              Teranga, d&apos;abord une attitude.
            </p>
          </div>

          <div
            ref={manifestoRef}
            className="lg:col-span-7 space-y-6 text-base sm:text-lg leading-relaxed max-w-2xl"
          >
            <p>
              {P1_WORDS.map((word, idx) => (
                <React.Fragment key={`p1-${idx}`}>
                  <span
                    style={{ opacity: getWordOpacity(idx) }}
                    className={`transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      word.toLowerCase().includes('teranga') ? 'italic' : ''
                    }`}
                  >
                    {word}
                  </span>
                  {idx < P1_WORDS.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </p>

            <p>
              {P2_WORDS.map((word, idx) => (
                <React.Fragment key={`p2-${idx}`}>
                  <span
                    style={{ opacity: getWordOpacity(P1_WORDS.length + idx) }}
                    className="transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    {word}
                  </span>
                  {idx < P2_WORDS.length - 1 ? ' ' : ''}
                </React.Fragment>
              ))}
            </p>

            <div className="pt-6 border-t border-[var(--surface-border)] grid grid-cols-3 gap-2.5 sm:gap-4 text-[11px] sm:text-xs tracking-[0.08em] sm:tracking-[0.12em] text-[var(--surface-fg-muted)]">
              <div className="teranga-radius-card p-2.5 sm:p-4 border border-[var(--surface-border)] bg-[var(--surface-bg)]">
                <span className="block font-display font-bold text-sm sm:text-xl text-[var(--surface-fg)] tracking-normal tabular-nums whitespace-nowrap">
                  260 g/m²
                </span>
                <span className="mt-1 block">Coton T-shirt</span>
              </div>
              <div className="teranga-radius-card p-2.5 sm:p-4 border border-[var(--surface-border)] bg-[var(--surface-bg)]">
                <span className="block font-display font-bold text-sm sm:text-xl text-[var(--surface-fg)] tracking-normal tabular-nums whitespace-nowrap">
                  380 g/m²
                </span>
                <span className="mt-1 block">Molleton Pull</span>
              </div>
              <div className="teranga-radius-card p-2.5 sm:p-4 border border-[var(--surface-border)] bg-[var(--surface-bg)]">
                <span className="block font-display font-bold text-sm sm:text-xl text-[var(--surface-fg)] tracking-normal whitespace-nowrap">
                  Dakar
                </span>
                <span className="mt-1 block">Studio &amp; stock</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/**
 * Slide 04 — Commander simplement : arguments clés avec traits fins tracés de gauche à droite.
 */
export const CheckoutArgumentsSection: React.FC = () => {
  const reducedMotion = usePrefersReducedMotion();
  const { ref: commanderHeaderRef, isVisible: commanderHeaderVisible } =
    useRevealOnce<HTMLDivElement>(0.15);
  const { ref: argsGridRef, isVisible: argsGridVisible } =
    useRevealOnce<HTMLDivElement>(0.18);

  return (
    <section
      id="commander"
      aria-labelledby="commander-title"
      className="teranga-slide teranga-section-pad flex items-center border-b border-[var(--surface-border)] bg-[var(--surface-secondary)] text-[var(--surface-fg)] teranga-color-surface"
    >
      <div className="teranga-container w-full px-4 sm:px-6 lg:px-10">
        <div
          ref={commanderHeaderRef}
          className={`max-w-2xl transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            commanderHeaderVisible
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-6'
          }`}
        >
          <div className="flex items-center gap-3 text-xs tracking-[0.18em] text-[var(--surface-fg-muted)]">
            <span className="font-semibold text-[var(--brand-accent)] tabular-nums">04</span>
            <span aria-hidden="true">/</span>
            <span className="uppercase">Sans création de compte</span>
          </div>
          <h2
            id="commander-title"
            className="font-display font-extrabold text-[clamp(1.65rem,3.4vw,2.75rem)] tracking-[-0.02em] leading-[1.08] mt-3 text-balance"
          >
            Commander en moins d&apos;une minute.
          </h2>
        </div>

        <div
          ref={argsGridRef}
          className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6"
        >
          {CHECKOUT_ARGUMENTS.map((arg, index) => (
            <div
              key={arg.num}
              style={{
                transitionDelay: reducedMotion ? '0ms' : `${index * 80}ms`,
              }}
              className={`teranga-radius-card relative overflow-hidden p-6 sm:p-8 border border-[var(--surface-border)] bg-[var(--surface-bg)] transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                argsGridVisible
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-6'
              }`}
            >
              {/* Trait fin supérieur tracé de gauche à droite via scaleX */}
              <span
                aria-hidden="true"
                style={{
                  transitionDelay: reducedMotion ? '0ms' : `${index * 80}ms`,
                }}
                className={`absolute top-0 left-0 right-0 h-[2px] bg-[var(--brand-accent)] origin-left transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  argsGridVisible ? 'scale-x-100' : 'scale-x-0'
                }`}
              />

              <span className="text-xs font-semibold tracking-[0.18em] text-[var(--brand-accent)] tabular-nums">
                {arg.num}
              </span>
              <h3 className="font-display font-bold text-lg sm:text-xl tracking-[-0.015em] mt-4">
                {arg.title}
              </h3>
              <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--surface-fg-muted)]">
                {arg.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
