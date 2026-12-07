import React, { useEffect, useRef, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useActiveSection, usePrefersReducedMotion } from '../hooks/useMotion';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
}

const SECTION_IDS = ['top', 'marque', 'collection', 'commander'] as const;

const NAV_LINKS = [
  { id: 'top', label: 'Accueil' },
  { id: 'marque', label: 'La marque' },
  { id: 'collection', label: 'Collection' },
  { id: 'commander', label: 'Commander' },
] as const;

/**
 * En-tête collant à 3 zones strictes :
 * - Effet verre dépoli (glassmorphism) au défilement (> 40 px)
 * - Ordre aligné sur le parcours en slides (Accueil, La marque, Collection, Commander)
 * - Soulignement accentué sur la section active et rebond compteur panier
 */
export const Header: React.FC<HeaderProps> = ({ cartCount, onOpenCart }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [bounceKey, setBounceKey] = useState(0);

  const prevCountRef = useRef(cartCount);
  const reducedMotion = usePrefersReducedMotion();
  const activeSection = useActiveSection(SECTION_IDS);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (cartCount > prevCountRef.current && !reducedMotion) {
      setBounceKey((k) => k + 1);
    }
    prevCountRef.current = cartCount;
  }, [cartCount, reducedMotion]);

  return (
    <header
      className={`sticky top-0 z-40 text-[var(--surface-fg)] teranga-color-surface transition-[background-color,backdrop-filter] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isScrolled
          ? 'bg-[var(--surface-bg)]/76 backdrop-blur-md backdrop-saturate-150'
          : 'bg-[var(--surface-bg)]/95'
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-[var(--surface-border-strong)] origin-left transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled ? 'opacity-100 scale-x-100' : 'opacity-40 scale-x-100'
        }`}
      />

      <div
        className={`teranga-container px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 sm:gap-8 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled ? 'scale-[0.988]' : 'scale-100'
        }`}
      >
        {/* Zone 1 : Logo */}
        <a
          href="#top"
          aria-label="TERANGA — Retour en haut de page"
          className="py-2 transition-opacity duration-200 hover:opacity-80 whitespace-nowrap shrink-0"
        >
          <BrandLogo size="sm" />
        </a>

        {/* Zone 2 : Navigation 4 liens une ligne */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                aria-current={isActive ? 'true' : undefined}
                className="relative py-1.5 whitespace-nowrap shrink-0 group"
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--brand-accent)] origin-left transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Zone 3 : Action Panier unique + menu mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Ouvrir le panier (${cartCount} article${cartCount > 1 ? 's' : ''})`}
            className="teranga-radius-control inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs sm:text-sm font-medium tracking-wide transition-opacity duration-200 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Panier</span>
            <span
              key={bounceKey}
              className={`tabular-nums font-semibold inline-block ${
                bounceKey > 0 ? 'animate-cart-bounce' : ''
              }`}
            >
              ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav"
            aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="teranga-radius-control md:hidden inline-flex items-center justify-center w-11 h-11 border border-[var(--surface-border-strong)] text-[var(--surface-fg)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Menu mobile déroulant */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navigation mobile"
          className="md:hidden border-t border-[var(--surface-border)] bg-[var(--surface-bg)] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium animate-tab-fade"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className={`py-2 whitespace-nowrap border-b-2 ${
                  isActive ? 'border-[var(--brand-accent)]' : 'border-transparent'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
};
