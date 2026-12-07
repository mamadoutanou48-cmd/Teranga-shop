import { GarmentSize, Product } from '../types';

/**
 * Structure de données simple pour gérer l'inventaire TERANGA.
 * Si `quantityAvailable` atteint 0 pour un produit, la carte produit
 * affiche automatiquement le statut « Épuisé » et désactive le bouton d'ajout au panier.
 */
export interface InventoryItem {
  productId: string;
  quantityAvailable: number;
  stockBySize: Record<GarmentSize, number>;
}

export type InventoryMap = Record<string, InventoryItem>;

/**
 * Inventaire initial de la boutique (modifiable en direct depuis l'Espace Admin).
 * Passez `quantityAvailable` à `0` sur n'importe quelle référence pour tester
 * le passage automatique au statut « Épuisé ».
 */
export const INITIAL_INVENTORY: InventoryMap = {
  'tshirt-teranga-noir': {
    productId: 'tshirt-teranga-noir',
    quantityAvailable: 16,
    stockBySize: { M: 4, L: 5, XL: 4, XXL: 3 },
  },
  'tshirt-teranga-beige': {
    productId: 'tshirt-teranga-beige',
    quantityAvailable: 12,
    stockBySize: { M: 3, L: 4, XL: 3, XXL: 2 },
  },
  'tshirt-teranga-blanc': {
    productId: 'tshirt-teranga-blanc',
    quantityAvailable: 10,
    stockBySize: { M: 2, L: 4, XL: 2, XXL: 2 },
  },
  'pullover-teranga-noir': {
    productId: 'pullover-teranga-noir',
    quantityAvailable: 14,
    stockBySize: { M: 3, L: 5, XL: 4, XXL: 2 },
  },
  'pullover-teranga-beige': {
    productId: 'pullover-teranga-beige',
    quantityAvailable: 8,
    stockBySize: { M: 2, L: 3, XL: 2, XXL: 1 },
  },
  'pullover-teranga-blanc': {
    productId: 'pullover-teranga-blanc',
    quantityAvailable: 9,
    stockBySize: { M: 2, L: 3, XL: 2, XXL: 2 },
  },
};

/**
 * Retourne la quantité disponible pour un produit en croisant l'inventaire et le produit.
 */
export function getAvailableStock(
  product: Product,
  inventory?: InventoryMap,
): number {
  if (typeof product.stock === 'number' && Number.isFinite(product.stock)) {
    return Math.max(0, Math.floor(product.stock));
  }
  const entry = inventory?.[product.id];
  if (entry) {
    return Math.max(0, Math.floor(entry.quantityAvailable));
  }
  return product.outOfStock ? 0 : 10;
}

/**
 * Détermine automatiquement si un produit est épuisé :
 * - quantité disponible === 0
 * - ou drapeau manuel `outOfStock === true`
 * - ou aucune taille active
 */
export function isProductSoldOut(
  product: Product,
  inventory?: InventoryMap,
): boolean {
  const qty = getAvailableStock(product, inventory);
  return qty <= 0 || product.outOfStock || product.sizes.length === 0;
}
