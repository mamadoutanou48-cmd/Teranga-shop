import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Logo TERANGA : une arche (la porte ouverte de l'hospitalité) contenant un T,
 * suivie du mot TERANGA en capitales très espacées.
 *
 * À REMPLACER : Remplacez le SVG ci-dessous par votre logo officiel TERANGA
 * (SVG vectoriel ou <img src="/votre-logo.svg" alt="TERANGA" />).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ className = '', size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-5 h-6' : 'w-6 h-7';
  const textSize = size === 'sm' ? 'text-sm tracking-[0.28em]' : 'text-base tracking-[0.32em]';

  return (
    <span className={`inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0 ${className}`}>
      {/* Arche de l'hospitalité avec T intégré */}
      <svg
        viewBox="0 0 28 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        {/* Arche extérieure */}
        <path
          d="M2 32V14C2 7.37258 7.37258 2 14 2C20.6274 2 26 7.37258 26 14V32"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        {/* T architectural intérieur */}
        <path
          d="M8.5 13H19.5M14 13V28"
          stroke="var(--brand-accent)"
          strokeWidth="2.4"
          strokeLinecap="square"
        />
      </svg>

      {/* Mot-symbole TERANGA */}
      <span className={`font-display font-extrabold uppercase leading-none ${textSize}`}>
        TERANGA
      </span>
    </span>
  );
};
