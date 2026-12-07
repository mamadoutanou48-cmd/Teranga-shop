/**
 * Suite de vérification des règles de sécurité TERANGA (Dirty Dozen).
 * Destinée à être exécutée avec @firebase/rules-unit-testing contre l'émulateur Firestore.
 */
export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: 'Shadow Field Injection',
    collection: 'products',
    payload: {
      name: 'T-shirt Test',
      category: 'tshirt',
      color: 'noir',
      colorLabel: 'Noir',
      price: 5000,
      sizes: ['M', 'L'],
      visible: true,
      outOfStock: false,
      imageUrl: '/src/assets/images/test.jpg',
      hasCustomMedia: false,
      description: 'Test',
      fabric: 'Coton',
      fit: 'Boxy',
      sortOrder: 1,
      isFeatured: true // champ fantôme interdit
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: 'Color Injection',
    collection: 'settings/store',
    payload: {
      noir: 'url(javascript:alert(1))',
      beige: '#D4C4A8',
      blanc: '#F4F0E6',
      whatsappNumber: '+221 77 366 19 92'
    },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: 'Oversized Media Payload',
    collection: 'productMedia',
    payload: {
      dataUrl: 'https://evil.example/payload'
    },
    expected: 'PERMISSION_DENIED'
  }
];
