import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatCFA } from '../data/defaults';
import {
  getAvailableStock,
  INITIAL_INVENTORY,
  isProductSoldOut,
} from '../data/inventory';
import { GarmentSize, Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface QuickViewModalProps {
  product: Product | null;
  imageSrc?: string;
  initialSize?: GarmentSize;
  onClose: () => void;
  onAddToCart: (product: Product, size: GarmentSize) => void;
}

/**
 * Modale « Aperçu rapide » affichant les détails essentiels du vêtement,
 * le sélecteur de taille et l'ajout immédiat au panier.
 */
export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  imageSrc,
  initialSize,
  onClose,
  onAddToCart,
}) => {
  const [selectedSize, setSelectedSize] = useState<GarmentSize>('L');

  useEffect(() => {
    if (!product) return;
    if (initialSize && product.sizes.includes(initialSize)) {
      setSelectedSize(initialSize);
    } else if (product.sizes.length > 0) {
      setSelectedSize(product.sizes[0]);
    }
  }, [product, initialSize]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const availableStock = getAvailableStock(product, INITIAL_INVENTORY);
  const isUnavailable = isProductSoldOut(product, INITIAL_INVENTORY);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--brand-noir)]/70 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-title"
    >
      <div
        className="teranga-radius-card overflow-hidden w-full max-w-3xl border border-[var(--surface-border-strong)] bg-[var(--surface-bg)] text-[var(--surface-fg)] grid grid-cols-1 md:grid-cols-2 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Visuel gauche */}
        <div className="aspect-[3/4] md:aspect-auto md:min-h-[460px] border-b md:border-b-0 md:border-r border-[var(--surface-border)] overflow-hidden bg-[var(--surface-elevated)]">
          <ProductVisual
            src={imageSrc || product.imageUrl}
            alt={`${product.name} ${product.colorLabel}`}
            category={product.category}
            color={product.color}
          />
        </div>

        {/* Informations et achat à droite */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg-muted)]">
                <span>{product.category === 'tshirt' ? 'T-shirt' : 'Pull-over'}</span>
                <span aria-hidden="true"> · </span>
                <span>{product.colorLabel}</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer l'aperçu rapide"
                className="teranga-radius-control w-10 h-10 -mt-2 -mr-2 inline-flex items-center justify-center border border-transparent hover:border-[var(--surface-border-strong)] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h2
              id="quick-view-title"
              className="font-display font-bold text-xl sm:text-2xl tracking-tight mt-3"
            >
              {product.name}
            </h2>

            <p className="mt-2 text-lg font-semibold tabular-nums text-[var(--brand-accent)]">
              {formatCFA(product.price)}
            </p>

            <p className="mt-4 text-sm leading-relaxed text-[var(--surface-fg-muted)]">
              {product.description}
            </p>

            <dl className="mt-6 pt-5 border-t border-[var(--surface-border)] space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--surface-fg-muted)]">Couleur</dt>
                <dd className="font-medium">{product.colorLabel}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--surface-fg-muted)]">Matière</dt>
                <dd className="font-medium text-right">{product.fabric}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--surface-fg-muted)]">Coupe</dt>
                <dd className="font-medium text-right">{product.fit}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--surface-fg-muted)]">Disponibilité</dt>
                <dd className="font-medium tabular-nums">
                  {isUnavailable ? 'Épuisé' : `En stock (${availableStock} dispo)`}
                </dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t border-[var(--surface-border)]">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg-muted)]">
                Choisir la taille
              </span>
              <span className="text-xs text-[var(--surface-fg-muted)]">
                {product.sizes.length > 0 ? `Taille ${selectedSize}` : 'Aucune taille'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {(['M', 'L', 'XL', 'XXL'] as GarmentSize[]).map((size) => {
                const available = product.sizes.includes(size) && !isUnavailable;
                const active = selectedSize === size && available;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(size)}
                    className={`teranga-radius-control h-11 text-sm font-medium border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      active
                        ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                        : available
                          ? 'border-[var(--surface-border-strong)] hover:border-[var(--surface-fg)] cursor-pointer'
                          : 'border-[var(--surface-border)] opacity-35 line-through cursor-not-allowed'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={isUnavailable}
              onClick={() => {
                onAddToCart(product, selectedSize);
                onClose();
              }}
              className={`teranga-radius-control mt-4 w-full min-h-[48px] px-6 py-3 text-sm font-semibold tracking-wide transition-opacity ${
                isUnavailable
                  ? 'bg-[var(--surface-elevated)] text-[var(--surface-fg-subtle)] cursor-not-allowed'
                  : 'bg-[var(--brand-accent)] text-[var(--accent-fg)] hover:opacity-90 cursor-pointer'
              }`}
            >
              {isUnavailable ? 'Épuisé' : 'Ajouter au panier'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
