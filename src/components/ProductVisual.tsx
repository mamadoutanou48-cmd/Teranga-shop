import React, { useState } from 'react';
import { GarmentCategory, GarmentColor } from '../types';

interface ProductVisualProps {
  src?: string;
  alt: string;
  category: GarmentCategory;
  color: GarmentColor;
  className?: string;
}

/**
 * Affiche la photo produit ou, en attente de photo / en cas d'erreur de chargement,
 * un mannequin dessiné minimaliste (maquette vectorielle) fidèle à la palette TERANGA.
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  src,
  alt,
  category,
  color,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  // Couleurs du fond et du vêtement dessiné en maquette (pilotées par variables CSS)
  const backdropStyle: React.CSSProperties =
    color === 'beige'
      ? {
          backgroundColor: 'var(--brand-noir)',
          color: 'var(--brand-beige)',
        }
      : color === 'noir'
        ? {
            backgroundColor: 'var(--brand-beige)',
            color: 'var(--brand-noir)',
          }
        : {
            backgroundColor: 'var(--surface-elevated)',
            color: 'var(--surface-fg)',
          };

  const garmentFill =
    color === 'noir'
      ? 'var(--brand-noir)'
      : color === 'beige'
        ? 'var(--brand-beige)'
        : 'var(--brand-blanc)';

  const garmentStroke =
    color === 'noir' ? 'var(--brand-beige)' : 'var(--brand-noir)';

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover object-center ${className}`}
      />
    );
  }

  return (
    <div
      style={backdropStyle}
      className={`w-full h-full flex flex-col items-center justify-center p-6 ${className}`}
      role="img"
      aria-label={alt}
    >
      {/* Maquette mannequin dessiné en attendant une photo */}
      <svg
        viewBox="0 0 240 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full max-w-[180px] h-auto"
        aria-hidden="true"
      >
        {/* Ligne d'épaule / silhouette mannequin minimaliste */}
        <circle cx="120" cy="36" r="14" stroke={garmentStroke} strokeWidth="1.5" />
        <path d="M113 50V62M127 50V62" stroke={garmentStroke} strokeWidth="1.5" />

        {category === 'tshirt' ? (
          <>
            {/* T-shirt boxy */}
            <path
              d="M92 64L52 84L64 134L84 128V242H156V128L176 134L188 84L148 64C142 74 132 78 120 78C108 78 98 74 92 64Z"
              fill={garmentFill}
              stroke={garmentStroke}
              strokeWidth="2"
            />
            <path
              d="M96 66C102 76 111 81 120 81C129 81 138 76 144 66"
              stroke={garmentStroke}
              strokeWidth="1.5"
            />
          </>
        ) : (
          <>
            {/* Pull-over manches longues */}
            <path
              d="M92 64L48 88L32 214L58 220L78 124V246H162V124L182 220L208 214L192 88L148 64C142 74 132 78 120 78C108 78 98 74 92 64Z"
              fill={garmentFill}
              stroke={garmentStroke}
              strokeWidth="2"
            />
            <path
              d="M78 232H162"
              stroke={garmentStroke}
              strokeWidth="1.5"
            />
          </>
        )}

        {/* Arche discrète TERANGA avec touche d'accent sur la poitrine */}
        <path
          d="M142 114V106C142 103.2 144.2 101 147 101C149.8 101 152 103.2 152 106V114"
          stroke="var(--brand-accent)"
          strokeWidth="1.7"
        />
        <path d="M144.5 106.5H149.5M147 106.5V112.5" stroke={garmentStroke} strokeWidth="1.4" />
      </svg>
      <span className="mt-3 text-[11px] uppercase tracking-[0.2em] opacity-75">
        Maquette · {category === 'tshirt' ? 'T-shirt' : 'Pull-over'}
      </span>
    </div>
  );
};
