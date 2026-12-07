import React from 'react';
import { Lock, Moon, Sun } from 'lucide-react';
import { normalizeWhatsAppDigits } from '../data/defaults';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  whatsappNumber: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
}

/**
 * Pied de page sobre : logo, Dakar, lien WhatsApp, bascule Clair/Sombre,
 * accès Espace propriétaire et copyright.
 */
export const Footer: React.FC<FooterProps> = ({
  whatsappNumber,
  isDark,
  onToggleTheme,
  onOpenAdmin,
}) => {
  const waHref = `https://wa.me/${normalizeWhatsAppDigits(whatsappNumber)}`;

  return (
    <footer className="bg-[var(--surface-bg)] text-[var(--surface-fg)] py-14 sm:py-16 teranga-color-surface">
      <div className="teranga-container px-4 sm:px-6 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-10 border-b border-[var(--surface-border)]">
          <div>
            <BrandLogo size="md" />
            <p className="font-signature text-xl mt-3 text-[var(--surface-fg-muted)]">
              L&apos;hospitalité se porte.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm">
            <span>Dakar, Sénégal</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="border-b border-[var(--brand-accent)] hover:text-[var(--brand-accent)] transition-colors"
            >
              WhatsApp {whatsappNumber}
            </a>
            <span aria-hidden="true" className="opacity-40">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="teranga-radius-control inline-flex items-center gap-2 px-3 py-1.5 border border-[var(--surface-border)] hover:border-[var(--surface-fg)] transition-colors cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Mode clair</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Mode sombre</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--surface-fg-muted)]">
          <p>© {new Date().getFullYear()} TERANGA · Dakar, Sénégal. Tous droits réservés.</p>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 py-1.5 hover:text-[var(--surface-fg)] transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Espace propriétaire</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
