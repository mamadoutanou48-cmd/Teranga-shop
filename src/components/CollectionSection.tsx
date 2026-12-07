import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, Search, SlidersHorizontal, X } from 'lucide-react';
import { ALL_SIZES, formatCFA } from '../data/defaults';
import {
  getAvailableStock,
  INITIAL_INVENTORY,
  isProductSoldOut,
} from '../data/inventory';
import { usePrefersReducedMotion, useRevealOnce } from '../hooks/useMotion';
import { GarmentCategory, GarmentColor, GarmentSize, Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface CollectionSectionProps {
  products: Product[];
  mediaMap: Record<string, string>;
  categoryFilter: 'all' | GarmentCategory;
  onCategoryChange: (cat: 'all' | GarmentCategory) => void;
  onAddToCart: (product: Product, size: GarmentSize) => void;
  onQuickView: (product: Product, size: GarmentSize) => void;
}

interface SearchSuggestion {
  id: string;
  label: string;
  sublabel: string;
  query: string;
  productId?: string;
}

type PriceFilter = 'all' | '5000' | '7000';
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'stock-first';

/**
 * Slide 03 — Collection :
 * - Grille 2 colonnes sur mobile, 3 sur tablette, 4 sur grand écran
 * - Filtres complets sur la gauche (catégorie, tailles, couleurs, prix, disponibilité)
 * - Recherche avec auto-complétion, tri et modale Aperçu rapide
 */
export const CollectionSection: React.FC<CollectionSectionProps> = ({
  products,
  mediaMap,
  categoryFilter,
  onCategoryChange,
  onAddToCart,
  onQuickView,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [selectedSizes, setSelectedSizes] = useState<GarmentSize[]>([]);
  const [selectedColors, setSelectedColors] = useState<GarmentColor[]>([]);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [cardSizes, setCardSizes] = useState<Record<string, GarmentSize>>({});
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const { ref: titleRef, isVisible: titleVisible } = useRevealOnce<HTMLDivElement>(0.15);
  const { ref: gridRef, isVisible: gridVisible } = useRevealOnce<HTMLDivElement>(0.1);

  const visibleProducts = useMemo(
    () =>
      products
        .filter((p) => p.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [products],
  );

  // Suggestions d'auto-complétion en temps réel
  const suggestions = useMemo<SearchSuggestion[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseSuggestions: SearchSuggestion[] = [
      ...visibleProducts.map((p) => ({
        id: `prod-${p.id}`,
        label: `${p.name} — ${p.colorLabel}`,
        sublabel: `${formatCFA(p.price)} · ${
          isProductSoldOut(p, INITIAL_INVENTORY) ? 'Épuisé' : 'En stock'
        }`,
        query: `${p.name} ${p.colorLabel}`,
        productId: p.id,
      })),
      {
        id: 'kw-tshirt',
        label: 'T-shirts TERANGA',
        sublabel: '5 000 F CFA · Coton peigné 260 g/m²',
        query: 'T-shirt',
      },
      {
        id: 'kw-pullover',
        label: 'Pull-overs TERANGA',
        sublabel: '7 000 F CFA · Molleton coton 380 g/m²',
        query: 'Pull-over',
      },
      {
        id: 'kw-beige',
        label: 'Teinte Beige sable',
        sublabel: 'T-shirt & Pull-over',
        query: 'Beige',
      },
      {
        id: 'kw-noir',
        label: 'Teinte Noir profond',
        sublabel: 'T-shirt & Pull-over',
        query: 'Noir',
      },
    ];

    if (!q) {
      return baseSuggestions.slice(0, 6);
    }

    return baseSuggestions
      .filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.sublabel.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [searchQuery, visibleProducts]);

  // Filtrage multi-critères + tri
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matching = visibleProducts.filter((product) => {
      if (categoryFilter !== 'all' && product.category !== categoryFilter) {
        return false;
      }

      if (selectedSizes.length > 0) {
        const matchesAnySize = selectedSizes.some((size) =>
          product.sizes.includes(size),
        );
        if (!matchesAnySize) return false;
      }

      if (selectedColors.length > 0 && !selectedColors.includes(product.color)) {
        return false;
      }

      if (priceFilter === '5000' && product.price > 5000) {
        return false;
      }
      if (priceFilter === '7000' && product.price < 6000) {
        return false;
      }

      if (inStockOnly && isProductSoldOut(product, INITIAL_INVENTORY)) {
        return false;
      }

      if (q) {
        const haystack = [
          product.name,
          product.colorLabel,
          product.category === 'tshirt' ? 't-shirt tshirt' : 'pull-over pullover sweat',
          product.description,
          product.fabric,
          product.fit,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === 'price-asc') {
      return [...matching].sort((a, b) => a.price - b.price || a.sortOrder - b.sortOrder);
    }
    if (sortBy === 'price-desc') {
      return [...matching].sort((a, b) => b.price - a.price || a.sortOrder - b.sortOrder);
    }
    if (sortBy === 'stock-first') {
      return [...matching].sort((a, b) => {
        const aSoldOut = isProductSoldOut(a, INITIAL_INVENTORY) ? 1 : 0;
        const bSoldOut = isProductSoldOut(b, INITIAL_INVENTORY) ? 1 : 0;
        return aSoldOut - bSoldOut || a.sortOrder - b.sortOrder;
      });
    }

    return matching;
  }, [
    visibleProducts,
    categoryFilter,
    selectedSizes,
    selectedColors,
    priceFilter,
    sortBy,
    inStockOnly,
    searchQuery,
  ]);

  // Fondu sortant puis cascade entrante au changement de filtre
  const filterRenderKey = `${categoryFilter}-${selectedSizes.join(',')}-${selectedColors.join(',')}-${priceFilter}-${sortBy}-${inStockOnly}-${searchQuery}`;
  const [displayedProducts, setDisplayedProducts] = useState<Product[]>(filteredProducts);
  const [isFilteringOut, setIsFilteringOut] = useState(false);
  const [cascadeEpoch, setCascadeEpoch] = useState(0);
  const prevFilterKeyRef = useRef(filterRenderKey);

  useEffect(() => {
    if (prevFilterKeyRef.current === filterRenderKey) {
      setDisplayedProducts(filteredProducts);
      return;
    }
    prevFilterKeyRef.current = filterRenderKey;

    if (reducedMotion) {
      setDisplayedProducts(filteredProducts);
      setIsFilteringOut(false);
      return;
    }

    setIsFilteringOut(true);
    const timer = window.setTimeout(() => {
      setDisplayedProducts(filteredProducts);
      setCascadeEpoch((e) => e + 1);
      setIsFilteringOut(false);
    }, 150);

    return () => window.clearTimeout(timer);
  }, [filteredProducts, filterRenderKey, reducedMotion]);

  const activeFiltersCount =
    (categoryFilter !== 'all' ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    (priceFilter !== 'all' ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const toggleSizeFilter = (size: GarmentSize) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  const toggleColorFilter = (color: GarmentColor) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  };

  const resetAllFilters = () => {
    onCategoryChange('all');
    setSelectedSizes([]);
    setSelectedColors([]);
    setPriceFilter('all');
    setSortBy('featured');
    setInStockOnly(false);
    setSearchQuery('');
  };

  const getSelectedCardSize = (product: Product): GarmentSize => {
    const existing = cardSizes[product.id];
    if (existing && product.sizes.includes(existing)) {
      return existing;
    }
    if (selectedSizes.length === 1 && product.sizes.includes(selectedSizes[0])) {
      return selectedSizes[0];
    }
    return product.sizes[0] || 'L';
  };

  const handleCardAdd = (product: Product) => {
    const size = getSelectedCardSize(product);
    onAddToCart(product, size);
    setAddedFeedbackId(product.id);
    window.setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === product.id ? null : prev));
    }, 1100);
  };

  const handleSuggestionSelect = (suggestion: SearchSuggestion) => {
    setSearchQuery(suggestion.query);
    setSuggestionsOpen(false);
    setHighlightedIndex(-1);
    if (suggestion.productId) {
      const target = visibleProducts.find((p) => p.id === suggestion.productId);
      if (target) {
        onQuickView(target, getSelectedCardSize(target));
      }
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!suggestionsOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setSuggestionsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        suggestions.length === 0 ? -1 : (prev + 1) % suggestions.length,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        suggestions.length === 0
          ? -1
          : (prev - 1 + suggestions.length) % suggestions.length,
      );
    } else if (e.key === 'Enter' && highlightedIndex >= 0 && suggestions[highlightedIndex]) {
      e.preventDefault();
      handleSuggestionSelect(suggestions[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setSuggestionsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const filterSidebarContent = (
    <div className="teranga-radius-card p-5 border border-[var(--surface-border)] bg-[var(--surface-card)] space-y-7">
      {/* Filtre Catégorie */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--surface-fg-muted)] mb-3">
          Catégorie
        </h3>
        <div className="space-y-1.5">
          {(
            [
              { id: 'all', label: 'Tout' },
              { id: 'tshirt', label: 'T-shirts' },
              { id: 'pullover', label: 'Pull-overs' },
            ] as const
          ).map((item) => {
            const active = categoryFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onCategoryChange(item.id)}
                className={`teranga-radius-control w-full py-2.5 px-3 text-left text-sm flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] font-semibold'
                    : 'hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <span>{item.label}</span>
                <span className="text-xs tabular-nums opacity-80">
                  {item.id === 'all'
                    ? visibleProducts.length
                    : visibleProducts.filter((p) => p.category === item.id).length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtre Tailles avec compteur */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--surface-fg-muted)] mb-3">
          Tailles
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {ALL_SIZES.map((size) => {
            const active = selectedSizes.includes(size);
            const countForSize = visibleProducts.filter((p) =>
              p.sizes.includes(size),
            ).length;
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSizeFilter(size)}
                className={`teranga-radius-control min-h-[40px] px-2.5 py-2 text-xs font-medium border flex items-center justify-between transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--surface-fg)]'
                }`}
              >
                <span>Taille {size}</span>
                <span className="tabular-nums opacity-65">{countForSize}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtre Couleurs avec compteur */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--surface-fg-muted)] mb-3">
          Couleurs
        </h3>
        <div className="space-y-2">
          {(
            [
              { id: 'noir', label: 'Noir', swatch: 'var(--brand-noir)' },
              { id: 'beige', label: 'Beige', swatch: 'var(--brand-beige)' },
              { id: 'blanc', label: 'Blanc', swatch: 'var(--brand-blanc)' },
            ] as const
          ).map((item) => {
            const active = selectedColors.includes(item.id);
            const countForColor = visibleProducts.filter(
              (p) => p.color === item.id,
            ).length;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleColorFilter(item.id)}
                className={`teranga-radius-control w-full min-h-[40px] px-3 py-2 border text-sm flex items-center justify-between transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  active
                    ? 'border-[var(--brand-accent)] bg-[var(--surface-elevated)] font-semibold'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--surface-fg)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-[2px] border border-[var(--surface-border-strong)] shrink-0"
                    style={{ backgroundColor: item.swatch }}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span className="text-xs tabular-nums opacity-70">{countForColor}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtre Prix */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--surface-fg-muted)] mb-3">
          Prix
        </h3>
        <div className="space-y-2">
          {(
            [
              { id: 'all', label: 'Tous les prix' },
              { id: '5000', label: '5 000 F CFA' },
              { id: '7000', label: '7 000 F CFA' },
            ] as const
          ).map((tier) => {
            const active = priceFilter === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={active}
                onClick={() => setPriceFilter(tier.id)}
                className={`teranga-radius-control w-full min-h-[38px] px-3 py-2 text-left text-xs font-medium border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                  active
                    ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                    : 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--surface-fg)]'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filtre Disponibilité */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--surface-fg-muted)] mb-2">
          Disponibilité
        </h3>
        <label className="flex items-center gap-2.5 py-1.5 cursor-pointer text-sm select-none">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-[var(--brand-accent)] cursor-pointer"
          />
          <span>En stock uniquement</span>
        </label>
      </div>

      {activeFiltersCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="teranga-radius-control w-full min-h-[42px] px-4 py-2 border border-[var(--surface-fg)] text-xs font-medium uppercase tracking-[0.14em] hover:bg-[var(--surface-fg)] hover:text-[var(--surface-bg)] transition-colors cursor-pointer"
        >
          Réinitialiser ({activeFiltersCount})
        </button>
      )}
    </div>
  );

  return (
    <section
      id="collection"
      aria-labelledby="collection-title"
      className="teranga-slide teranga-section-pad border-b border-[var(--surface-border)] bg-[var(--surface-bg)] text-[var(--surface-fg)] teranga-color-surface"
    >
      <div className="teranga-container px-4 sm:px-6 lg:px-10">
        {/* En-tête de section + recherche auto-complète */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--surface-border)]">
          <div
            ref={titleRef}
            className={`transition-[opacity,transform] duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              titleVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
          >
            <div className="flex items-center gap-3 text-xs tracking-[0.18em] text-[var(--surface-fg-muted)]">
              <span className="font-semibold text-[var(--brand-accent)] tabular-nums">03</span>
              <span aria-hidden="true">/</span>
              <span className="uppercase">Dakar · Essentiels</span>
            </div>
            <h2
              id="collection-title"
              className="font-display font-extrabold text-[clamp(1.65rem,3.4vw,2.75rem)] tracking-[-0.02em] leading-[1.08] mt-2"
            >
              La Collection
            </h2>
          </div>

          <div ref={searchContainerRef} className="relative w-full lg:max-w-md">
            <label htmlFor="collection-search" className="sr-only">
              Rechercher un article, une couleur ou une matière
            </label>
            <div className="teranga-radius-control relative flex items-center border border-[var(--surface-border-strong)] bg-[var(--surface-card)]">
              <Search
                className="w-4 h-4 ml-3.5 text-[var(--surface-fg-muted)] shrink-0"
                aria-hidden="true"
              />
              <input
                id="collection-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSuggestionsOpen(true);
                  setHighlightedIndex(-1);
                }}
                onFocus={() => setSuggestionsOpen(true)}
                onBlur={() => {
                  window.setTimeout(() => setSuggestionsOpen(false), 160);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder="Rechercher T-shirt, Pull-over, Beige, Noir…"
                role="combobox"
                aria-expanded={suggestionsOpen}
                aria-controls="search-suggestions-list"
                aria-autocomplete="list"
                className="w-full min-h-[46px] px-3 py-2.5 bg-transparent text-sm placeholder:text-[var(--surface-fg-subtle)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSuggestionsOpen(false);
                  }}
                  aria-label="Effacer la recherche"
                  className="px-3 min-h-[46px] inline-flex items-center justify-center hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {suggestionsOpen && suggestions.length > 0 && (
              <ul
                id="search-suggestions-list"
                role="listbox"
                className="teranga-radius-control absolute left-0 right-0 top-full mt-1 z-30 border border-[var(--surface-border-strong)] bg-[var(--surface-bg)] divide-y divide-[var(--surface-border)] shadow-lg"
              >
                {suggestions.map((suggestion, index) => (
                  <li
                    key={suggestion.id}
                    role="option"
                    aria-selected={highlightedIndex === index}
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSuggestionSelect(suggestion);
                      }}
                      className={`w-full px-4 py-3 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                        highlightedIndex === index
                          ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)]'
                          : 'hover:bg-[var(--surface-secondary)]'
                      }`}
                    >
                      <span className="text-sm font-medium truncate">
                        {suggestion.label}
                      </span>
                      <span className="text-xs opacity-75 whitespace-nowrap shrink-0">
                        {suggestion.sublabel}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Barre rapide Catégories + Tri + Compteur + Filtres mobile */}
        <div className="py-5 border-b border-[var(--surface-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Tout' },
                { id: 'tshirt', label: 'T-shirts' },
                { id: 'pullover', label: 'Pull-overs' },
              ] as const
            ).map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onCategoryChange(tab.id)}
                  className={`teranga-radius-control px-4 py-2 min-h-[40px] text-xs sm:text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] border-[var(--brand-accent)]'
                      : 'border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="collection-sort"
                className="text-xs uppercase tracking-[0.14em] text-[var(--surface-fg-muted)]"
              >
                Trier
              </label>
              <select
                id="collection-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="teranga-radius-control min-h-[40px] px-3 py-1.5 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs font-medium cursor-pointer"
              >
                <option value="featured">Sélection</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="stock-first">En stock d&apos;abord</option>
              </select>
            </div>

            <span className="text-xs uppercase tracking-[0.14em] text-[var(--surface-fg-muted)] tabular-nums">
              {filteredProducts.length} {filteredProducts.length > 1 ? 'pièces' : 'pièce'}
            </span>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="teranga-radius-control lg:hidden inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] border border-[var(--surface-border-strong)] bg-[var(--surface-card)] text-xs uppercase tracking-[0.14em] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filtres{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
            </button>
          </div>
        </div>

        {/* Barre des filtres actifs */}
        {activeFiltersCount > 0 && (
          <div className="py-3.5 border-b border-[var(--surface-border)] flex flex-wrap items-center gap-2 text-xs">
            <span className="uppercase tracking-[0.14em] text-[var(--surface-fg-muted)] mr-1">
              Filtres actifs :
            </span>

            {categoryFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onCategoryChange('all')}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] cursor-pointer"
              >
                <span>{categoryFilter === 'tshirt' ? 'T-shirts' : 'Pull-overs'}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}

            {selectedSizes.map((size) => (
              <button
                key={`chip-size-${size}`}
                type="button"
                onClick={() => toggleSizeFilter(size)}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] cursor-pointer"
              >
                <span>Taille {size}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            ))}

            {selectedColors.map((color) => (
              <button
                key={`chip-color-${color}`}
                type="button"
                onClick={() => toggleColorFilter(color)}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] capitalize cursor-pointer"
              >
                <span>{color}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            ))}

            {priceFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setPriceFilter('all')}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] cursor-pointer"
              >
                <span>{priceFilter === '5000' ? '5 000 F CFA' : '7 000 F CFA'}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}

            {inStockOnly && (
              <button
                type="button"
                onClick={() => setInStockOnly(false)}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] cursor-pointer"
              >
                <span>En stock</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}

            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="teranga-radius-control inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--surface-border-strong)] bg-[var(--surface-card)] hover:border-[var(--surface-fg)] cursor-pointer"
              >
                <span>&laquo; {searchQuery.trim()} &raquo;</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-auto underline underline-offset-4 hover:opacity-75 cursor-pointer"
            >
              Tout effacer
            </button>
          </div>
        )}

        {/* Panneau filtres mobile repliable */}
        {mobileFiltersOpen && (
          <div className="lg:hidden py-5 border-b border-[var(--surface-border)] animate-tab-fade">
            {filterSidebarContent}
          </div>
        )}

        {/* Sidebar gauche (desktop) + Grille 2 col mobile / 3 col tablette / 4 col desktop */}
        <div className="pt-8 lg:pt-10 flex flex-col lg:flex-row gap-8 lg:gap-10 items-start">
          <aside
            aria-label="Filtres de la collection"
            className="hidden lg:block w-56 shrink-0 sticky top-24"
          >
            {filterSidebarContent}
          </aside>

          <div ref={gridRef} className="flex-1 w-full">
            {displayedProducts.length === 0 && !isFilteringOut ? (
              <div className="teranga-radius-card border border-[var(--surface-border)] bg-[var(--surface-card)] p-10 sm:p-14 text-center animate-reveal-up">
                <p className="font-display font-bold text-lg sm:text-xl">
                  Aucune pièce ne correspond à ces critères.
                </p>
                <p className="mt-2 text-sm text-[var(--surface-fg-muted)]">
                  Essayez d&apos;élargir votre sélection de taille, couleur ou recherche.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="teranga-radius-control mt-6 px-5 py-3 min-h-[44px] bg-[var(--brand-accent)] text-[var(--accent-fg)] text-xs font-semibold uppercase tracking-[0.14em] cursor-pointer"
                >
                  Afficher toute la collection
                </button>
              </div>
            ) : (
              <div
                key={`grid-${cascadeEpoch}`}
                className={`grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isFilteringOut ? 'opacity-0' : 'opacity-100'
                }`}
              >
                {displayedProducts.map((product, idx) => {
                  const chosenSize = getSelectedCardSize(product);
                  const resolvedImage =
                    product.hasCustomMedia && mediaMap[product.id]
                      ? mediaMap[product.id]
                      : product.imageUrl;
                  const availableStock = getAvailableStock(product, INITIAL_INVENTORY);
                  const isUnavailable = isProductSoldOut(product, INITIAL_INVENTORY);
                  const justAdded = addedFeedbackId === product.id;

                  return (
                    <article
                      key={product.id}
                      style={{
                        animationDelay:
                          gridVisible && !reducedMotion ? `${idx * 80}ms` : '0ms',
                      }}
                      className={`teranga-radius-card group flex flex-col overflow-hidden border border-[var(--surface-border)] bg-[var(--surface-card)] teranga-color-surface transition-[transform,box-shadow,border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.01] hover:border-[var(--surface-border-strong)] hover:shadow-[0_14px_30px_-12px_rgba(12,13,16,0.16)] dark:hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)] ${
                        gridVisible ? 'animate-card-cascade' : 'opacity-0 translate-y-4'
                      }`}
                    >
                      {/* Visuel 3:4 + Aperçu rapide */}
                      <div className="relative aspect-[3/4] overflow-hidden border-b border-[var(--surface-border)] bg-[var(--surface-elevated)]">
                        <div
                          onClick={() => onQuickView(product, chosenSize)}
                          className="w-full h-full cursor-pointer"
                        >
                          <ProductVisual
                            src={resolvedImage}
                            alt={`${product.name} ${product.colorLabel}`}
                            category={product.category}
                            color={product.color}
                            className="transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                          />
                        </div>

                        {isUnavailable && (
                          <span className="teranga-radius-control absolute top-2.5 left-2.5 px-2 py-1 bg-[var(--brand-noir)] text-[var(--brand-blanc)] text-[10px] font-semibold uppercase tracking-[0.14em]">
                            Épuisé
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onQuickView(product, chosenSize)}
                          className="teranga-radius-control absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] bg-[var(--surface-bg)]/92 text-[var(--surface-fg)] border border-[var(--surface-border-strong)] text-[11px] sm:text-xs font-medium hover:bg-[var(--surface-fg)] hover:text-[var(--surface-bg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span className="hidden sm:inline">Aperçu rapide</span>
                          <span className="sm:hidden">Aperçu</span>
                        </button>
                      </div>

                      {/* Métadonnées et sélecteur de taille */}
                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
                            <h3 className="font-display font-bold text-xs sm:text-sm tracking-[-0.01em] leading-snug">
                              {product.name}
                            </h3>
                            <span className="text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap shrink-0">
                              {formatCFA(product.price)}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[var(--surface-fg-muted)]">
                            <span>{product.colorLabel}</span>
                            <span aria-hidden="true"> · </span>
                            <span className="tabular-nums">
                              {isUnavailable ? 'Épuisé' : `${availableStock} dispo`}
                            </span>
                          </p>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-[var(--surface-border)]">
                          <div
                            className="grid grid-cols-4 gap-1"
                            role="group"
                            aria-label={`Choisir une taille pour ${product.name} ${product.colorLabel}`}
                          >
                            {ALL_SIZES.map((size) => {
                              const available = product.sizes.includes(size) && !isUnavailable;
                              const active = chosenSize === size && available;
                              return (
                                <button
                                  key={size}
                                  type="button"
                                  disabled={!available}
                                  onClick={() =>
                                    setCardSizes((prev) => ({
                                      ...prev,
                                      [product.id]: size,
                                    }))
                                  }
                                  className={`teranga-radius-control min-h-[34px] sm:min-h-[36px] text-[11px] font-medium border transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    active
                                      ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                                      : available
                                        ? 'border-[var(--surface-border)] bg-[var(--surface-bg)] hover:border-[var(--surface-fg)] cursor-pointer'
                                        : 'border-[var(--surface-border)] opacity-30 line-through cursor-not-allowed'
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
                            onClick={() => handleCardAdd(product)}
                            className={`teranga-radius-control w-full min-h-[40px] sm:min-h-[42px] px-2.5 py-2 text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap truncate transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              isUnavailable
                                ? 'bg-[var(--surface-elevated)] text-[var(--surface-fg-subtle)] border border-[var(--surface-border)] cursor-not-allowed'
                                : justAdded
                                  ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] border border-[var(--brand-accent)] cursor-pointer'
                                  : 'bg-[var(--surface-fg)] text-[var(--surface-bg)] hover:bg-[var(--brand-accent)] hover:text-[var(--accent-fg)] cursor-pointer'
                            }`}
                          >
                            {isUnavailable
                              ? 'Épuisé'
                              : justAdded
                                ? `Ajouté · ${chosenSize}`
                                : 'Ajouter au panier'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
