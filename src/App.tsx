/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { AdminPanel } from './components/AdminPanel';
import {
  BrandManifestoSection,
  CheckoutArgumentsSection,
} from './components/BrandAndCheckoutInfo';
import { CartDrawer } from './components/CartDrawer';
import { CollectionSection } from './components/CollectionSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { IntroOverlay } from './components/IntroOverlay';
import { QuickViewModal } from './components/QuickViewModal';
import { SlideRail } from './components/SlideRail';
import {
  DEFAULT_PRODUCTS,
  DEFAULT_STORE_SETTINGS,
  OWNER_EMAIL,
} from './data/defaults';
import {
  getAvailableStock,
  INITIAL_INVENTORY,
  isProductSoldOut,
} from './data/inventory';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  BrandColors,
  CartItem,
  GarmentCategory,
  GarmentSize,
  Product,
  StoreSettings,
} from './types';

function applyBrandColorsToRoot(colors: BrandColors): void {
  const root = document.documentElement;
  root.style.setProperty('--brand-noir', colors.noir);
  root.style.setProperty('--brand-beige', colors.beige);
  root.style.setProperty('--brand-blanc', colors.blanc);
}

function StorefrontContent() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('teranga-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [mediaMap, setMediaMap] = useState<Record<string, string>>({});

  const [categoryFilter, setCategoryFilter] = useState<'all' | GarmentCategory>('all');
  const [quickViewTarget, setQuickViewTarget] = useState<{
    product: Product;
    size: GarmentSize;
  } | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('teranga-cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [introReady, setIntroReady] = useState(false);

  // Synchronisation du thème clair/sombre sur <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('teranga-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  // Persistance locale du panier client
  useEffect(() => {
    try {
      window.localStorage.setItem('teranga-cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Suivi de session Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Écoute temps réel des paramètres de marque publiés (couleurs + WhatsApp)
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'store');
    const unsubscribe = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const nextSettings: StoreSettings = {
            noir: typeof data.noir === 'string' ? data.noir : DEFAULT_STORE_SETTINGS.noir,
            beige: typeof data.beige === 'string' ? data.beige : DEFAULT_STORE_SETTINGS.beige,
            blanc: typeof data.blanc === 'string' ? data.blanc : DEFAULT_STORE_SETTINGS.blanc,
            whatsappNumber:
              typeof data.whatsappNumber === 'string'
                ? data.whatsappNumber
                : DEFAULT_STORE_SETTINGS.whatsappNumber,
          };
          setSettings(nextSettings);
          applyBrandColorsToRoot(nextSettings);
        } else {
          applyBrandColorsToRoot(DEFAULT_STORE_SETTINGS);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/store');
      },
    );
    return unsubscribe;
  }, []);

  // Écoute temps réel des produits publiés (tous si propriétaire connecté, sinon visibles uniquement)
  useEffect(() => {
    if (!authReady) return;
    const isOwner = Boolean(
      user &&
        user.emailVerified &&
        user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase(),
    );

    const productsQuery = isOwner
      ? query(collection(db, 'products'), limit(50))
      : query(
          collection(db, 'products'),
          where('visible', '==', true),
          limit(50),
        );

    const unsubscribe = onSnapshot(
      productsQuery,
      (snapshot) => {
        if (snapshot.empty && !isOwner) {
          // Avant la première publication admin, afficher le catalogue TERANGA par défaut
          setProducts(DEFAULT_PRODUCTS);
          return;
        }
        if (snapshot.empty && isOwner) {
          setProducts(DEFAULT_PRODUCTS);
          return;
        }
        const loaded: Product[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name || 'Article TERANGA'),
            category: d.category === 'pullover' ? 'pullover' : 'tshirt',
            color:
              d.color === 'beige' || d.color === 'blanc' ? d.color : 'noir',
            colorLabel: String(d.colorLabel || 'Noir'),
            price: Number(d.price) || 0,
            sizes: Array.isArray(d.sizes) ? (d.sizes as GarmentSize[]) : ['M', 'L', 'XL', 'XXL'],
            visible: d.visible !== false,
            outOfStock: Boolean(d.outOfStock),
            stock:
              typeof d.stock === 'number'
                ? Math.max(0, Math.floor(d.stock))
                : d.outOfStock
                  ? 0
                  : 10,
            imageUrl: String(d.imageUrl || ''),
            hasCustomMedia: Boolean(d.hasCustomMedia),
            description: String(d.description || ''),
            fabric: String(d.fabric || ''),
            fit: String(d.fit || ''),
            sortOrder: Number(d.sortOrder) || 99,
          };
        });
        setProducts(loaded.sort((a, b) => a.sortOrder - b.sortOrder));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
      },
    );
    return unsubscribe;
  }, [authReady, user]);

  // Chargement à la demande des médias personnalisés importés depuis l'Admin
  useEffect(() => {
    const missingIds = products
      .filter((p) => p.hasCustomMedia && !mediaMap[p.id])
      .map((p) => p.id);

    if (missingIds.length === 0) return;

    let cancelled = false;
    void Promise.all(
      missingIds.map(async (id) => {
        try {
          const snap = await getDoc(doc(db, 'productMedia', id));
          if (snap.exists() && !cancelled) {
            const dataUrl = snap.data().dataUrl;
            if (typeof dataUrl === 'string') {
              setMediaMap((prev) => ({ ...prev, [id]: dataUrl }));
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `productMedia/${id}`);
        }
      }),
    );

    return () => {
      cancelled = true;
    };
  }, [products, mediaMap]);

  const handleSelectPulloversFromHero = () => {
    setCategoryFilter('pullover');
    const el = document.getElementById('collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: Product, size: GarmentSize) => {
    if (isProductSoldOut(product, INITIAL_INVENTORY)) {
      return;
    }

    const maxAvailable = getAvailableStock(product, INITIAL_INVENTORY);
    const resolvedImage =
      product.hasCustomMedia && mediaMap[product.id]
        ? mediaMap[product.id]
        : product.imageUrl;

    setCart((prev) => {
      const totalForProduct = prev
        .filter((item) => item.productId === product.id)
        .reduce((sum, item) => sum + item.quantity, 0);

      if (totalForProduct >= maxAvailable) {
        return prev;
      }

      const existingIndex = prev.findIndex(
        (item) => item.productId === product.id && item.size === size,
      );
      if (existingIndex >= 0) {
        return prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          category: product.category,
          colorLabel: product.colorLabel,
          size,
          price: product.price,
          quantity: 1,
          imageUrl: resolvedImage,
        },
      ];
    });
  };

  const handleUpdateQuantity = (
    productId: string,
    size: GarmentSize,
    delta: number,
  ) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (productId: string, size: GarmentSize) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size),
      ),
    );
  };

  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-bg)] text-[var(--surface-fg)] teranga-color-surface">
      <IntroOverlay onComplete={() => setIntroReady(true)} />

      <Header cartCount={cartTotalCount} onOpenCart={() => setIsCartOpen(true)} />

      <SlideRail />

      <main className="flex-1">
        <Hero
          isDark={isDark}
          introReady={introReady}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSelectPullovers={handleSelectPulloversFromHero}
        />

        <BrandManifestoSection />

        <CollectionSection
          products={products}
          mediaMap={mediaMap}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          onAddToCart={handleAddToCart}
          onQuickView={(product, size) =>
            setQuickViewTarget({ product, size })
          }
        />

        <CheckoutArgumentsSection />
      </main>

      <Footer
        whatsappNumber={settings.whatsappNumber}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenAdmin={() => setIsAdminOpen(true)}
      />

      <QuickViewModal
        product={quickViewTarget?.product || null}
        imageSrc={
          quickViewTarget?.product &&
          quickViewTarget.product.hasCustomMedia &&
          mediaMap[quickViewTarget.product.id]
            ? mediaMap[quickViewTarget.product.id]
            : quickViewTarget?.product.imageUrl
        }
        initialSize={quickViewTarget?.size}
        onClose={() => setQuickViewTarget(null)}
        onAddToCart={(product, size) => {
          handleAddToCart(product, size);
          setIsCartOpen(true);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        whatsappNumber={settings.whatsappNumber}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
      />

      <AdminPanel
        isOpen={isAdminOpen}
        user={user}
        authReady={authReady}
        products={products}
        mediaMap={mediaMap}
        settings={settings}
        onLivePreviewColors={applyBrandColorsToRoot}
        onClose={() => setIsAdminOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontContent />
    </ErrorBoundary>
  );
}
