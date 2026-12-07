import { BrandColors, GarmentSize, Product, StoreSettings } from '../types';

/**
 * À REMPLACER : E-mail du propriétaire autorisé à accéder à l'Espace Admin.
 */
export const OWNER_EMAIL = 'mamadoutanou48@gmail.com';

/**
 * Palette d'origine stricte TERANGA.
 */
export const DEFAULT_BRAND_COLORS: BrandColors = {
  noir: '#0C0D10',
  beige: '#C8BBA6',
  blanc: '#F5F3EE',
};

/**
 * À REMPLACER : Numéro WhatsApp par défaut de la boutique (+221 77 366 19 92).
 */
export const DEFAULT_WHATSAPP_NUMBER = '+221 77 366 19 92';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  ...DEFAULT_BRAND_COLORS,
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
};

export const ALL_SIZES: GarmentSize[] = ['M', 'L', 'XL', 'XXL'];

/**
 * Catalogue initial TERANGA (6 références : T-shirt et Pull-over en Noir, Beige, Blanc).
 * À REMPLACER : Remplacez les chemins `imageUrl` par vos propres photos si nécessaire
 * ou modifiez directement depuis l'Espace Admin.
 */
export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'tshirt-teranga-noir',
    name: 'T-shirt TERANGA',
    category: 'tshirt',
    color: 'noir',
    colorLabel: 'Noir',
    price: 5000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 16,
    imageUrl: '/src/assets/images/tshirt_teranga_noir_1796634137336.jpg',
    hasCustomMedia: false,
    description:
      'Coton peigné épais au tombé net. Coupe droite pensée pour le climat de Dakar, col côtelé indéformable.',
    fabric: 'Coton peigné 260 g/m²',
    fit: 'Coupe boxy Dakar',
    sortOrder: 1,
  },
  {
    id: 'tshirt-teranga-beige',
    name: 'T-shirt TERANGA',
    category: 'tshirt',
    color: 'beige',
    colorLabel: 'Beige',
    price: 5000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 12,
    imageUrl: '/src/assets/images/tshirt_teranga_beige_1796634138212.jpg',
    hasCustomMedia: false,
    description:
      'Teinte sable chaud inspirée de la corniche dakaroise. Maille dense et respirante, finitions double piqûre.',
    fabric: 'Coton peigné 260 g/m²',
    fit: 'Coupe boxy Dakar',
    sortOrder: 2,
  },
  {
    id: 'tshirt-teranga-blanc',
    name: 'T-shirt TERANGA',
    category: 'tshirt',
    color: 'blanc',
    colorLabel: 'Blanc',
    price: 5000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 10,
    imageUrl: '/src/assets/images/tshirt_teranga_blanc_1796634138636.jpg',
    hasCustomMedia: false,
    description:
      'Blanc cassé minéral, opaque et structuré. Une pièce du quotidien à l’élégance discrète.',
    fabric: 'Coton peigné 260 g/m²',
    fit: 'Coupe boxy Dakar',
    sortOrder: 3,
  },
  {
    id: 'pullover-teranga-noir',
    name: 'Pull-over TERANGA',
    category: 'pullover',
    color: 'noir',
    colorLabel: 'Noir',
    price: 7000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 14,
    imageUrl: '/src/assets/images/pullover_teranga_noir_1796634139488.jpg',
    hasCustomMedia: false,
    description:
      'Molleton bouclé dense pour les soirées fraîches de l’océan. Épaules tombantes et bords-côtes fermes.',
    fabric: 'Molleton coton 380 g/m²',
    fit: 'Coupe ample structurée',
    sortOrder: 4,
  },
  {
    id: 'pullover-teranga-beige',
    name: 'Pull-over TERANGA',
    category: 'pullover',
    color: 'beige',
    colorLabel: 'Beige',
    price: 7000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 8,
    imageUrl: '/src/assets/images/pullover_teranga_beige_1796634137747.jpg',
    hasCustomMedia: false,
    description:
      'Sable brut et toucher sec. Silhouette sobre, coutures renforcées aux emmanchures.',
    fabric: 'Molleton coton 380 g/m²',
    fit: 'Coupe ample structurée',
    sortOrder: 5,
  },
  {
    id: 'pullover-teranga-blanc',
    name: 'Pull-over TERANGA',
    category: 'pullover',
    color: 'blanc',
    colorLabel: 'Blanc',
    price: 7000,
    sizes: ['M', 'L', 'XL', 'XXL'],
    visible: true,
    outOfStock: false,
    stock: 9,
    imageUrl: '/src/assets/images/pullover_teranga_blanc_1796634139211.jpg',
    hasCustomMedia: false,
    description:
      'Écru lumineux, coton non brossé intérieur pour un port confortable toute l’année à Dakar.',
    fabric: 'Molleton coton 380 g/m²',
    fit: 'Coupe ample structurée',
    sortOrder: 6,
  },
];

/**
 * Formate un montant au standard sénégalais : "5 000 F CFA"
 */
export function formatCFA(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} F CFA`;
}

/**
 * Nettoie un numéro de téléphone pour construire un lien wa.me valide.
 */
export function normalizeWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `221${digits}`;
  }
  return digits || '221773661992';
}
