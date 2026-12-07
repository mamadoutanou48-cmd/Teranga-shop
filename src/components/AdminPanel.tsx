import React, { useEffect, useMemo, useState } from 'react';
import {
  doc,
  deleteDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  ImagePlus,
  LogOut,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  ALL_SIZES,
  DEFAULT_BRAND_COLORS,
  formatCFA,
  normalizeWhatsAppDigits,
  OWNER_EMAIL,
} from '../data/defaults';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  BrandColors,
  GarmentCategory,
  GarmentColor,
  GarmentSize,
  Product,
  StoreSettings,
} from '../types';
import { ProductVisual } from './ProductVisual';

interface AdminPanelProps {
  isOpen: boolean;
  user: User | null;
  authReady: boolean;
  products: Product[];
  mediaMap: Record<string, string>;
  settings: StoreSettings;
  onLivePreviewColors: (colors: BrandColors) => void;
  onClose: () => void;
}

type AdminTab = 'dashboard' | 'products' | 'appearance';

/**
 * Compresse une image importée via <canvas> en WebP (largeur max 640 px)
 * afin de garantir un chargement rapide sur mobile et le respect des limites Firestore.
 */
async function compressImageToWebP(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const webp = canvas.toDataURL('image/webp', 0.76);
        if (webp.startsWith('data:image/webp')) {
          resolve(webp);
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        }
      };
      img.onerror = () => reject(new Error('Lecture image impossible'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Lecture fichier impossible'));
    reader.readAsDataURL(file);
  });
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  user,
  authReady,
  products,
  mediaMap,
  settings,
  onLivePreviewColors,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [draftProducts, setDraftProducts] = useState<Product[]>([]);
  const [draftMedia, setDraftMedia] = useState<Record<string, string>>({});
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Formulaire d'ajout d'un nouvel article
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<GarmentCategory>('tshirt');
  const [newColor, setNewColor] = useState<GarmentColor>('noir');
  const [newPrice, setNewPrice] = useState('5000');
  const [newStock, setNewStock] = useState('10');
  const [newSizes, setNewSizes] = useState<GarmentSize[]>(['M', 'L', 'XL', 'XXL']);
  const [newDescription, setNewDescription] = useState('');
  const [newFabric, setNewFabric] = useState('Coton peigné 260 g/m²');
  const [newFit, setNewFit] = useState('Coupe boxy Dakar');
  const [newImageDataUrl, setNewImageDataUrl] = useState<string>('');
  const [addFormError, setAddFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftProducts(products.map((p) => ({ ...p, sizes: [...p.sizes] })));
    setDraftMedia({ ...mediaMap });
    setDraftSettings({ ...settings });
    setDeletedIds([]);
    setConfirmDeleteId(null);
    setPublishStatus(null);
  }, [isOpen, products, mediaMap, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const isOwner = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase(),
  );

  const stats = useMemo(() => {
    const total = draftProducts.length;
    const visible = draftProducts.filter((p) => p.visible).length;
    const outOfStock = draftProducts.filter(
      (p) => p.outOfStock || p.stock <= 0,
    ).length;
    const withPhoto = draftProducts.filter(
      (p) => Boolean(p.imageUrl) || (p.hasCustomMedia && Boolean(draftMedia[p.id])),
    ).length;
    const averagePrice =
      total > 0
        ? Math.round(
            draftProducts.reduce((sum, p) => sum + (Number(p.price) || 0), 0) /
              total,
          )
        : 0;
    return { total, visible, outOfStock, withPhoto, averagePrice };
  }, [draftProducts, draftMedia]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `Connexion impossible : ${err.message}`
          : 'Connexion Google interrompue.',
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const updateProductField = <K extends keyof Product>(
    id: string,
    field: K,
    value: Product[K],
  ) => {
    setDraftProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    );
  };

  const toggleProductSize = (id: string, size: GarmentSize) => {
    setDraftProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const exists = p.sizes.includes(size);
        const nextSizes = exists
          ? p.sizes.filter((s) => s !== size)
          : ALL_SIZES.filter((s) => s === size || p.sizes.includes(s));
        return { ...p, sizes: nextSizes };
      }),
    );
  };

  const handleImageUpload = async (productId: string, file?: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToWebP(file);
      setDraftMedia((prev) => ({ ...prev, [productId]: dataUrl }));
      setDraftProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, hasCustomMedia: true } : p,
        ),
      );
      setPublishStatus('Photo importée en brouillon. Cliquez sur « Enregistrer et publier ».');
    } catch {
      setPublishStatus('Format image non pris en charge.');
    }
  };

  const handleNewProductImage = async (file?: File | null) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageToWebP(file);
      setNewImageDataUrl(dataUrl);
    } catch {
      setAddFormError('Impossible de traiter cette image.');
    }
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const numericPrice = Number(newPrice);
    if (!trimmedName) {
      setAddFormError('Le nom du produit est obligatoire.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setAddFormError('Indiquez un prix valide en F CFA.');
      return;
    }

    const safeSlug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40);
    const id = `${safeSlug || 'article'}-${Date.now().toString(36)}`;

    const colorLabel =
      newColor === 'noir' ? 'Noir' : newColor === 'beige' ? 'Beige' : 'Blanc';

    const numericStock = Math.max(0, Math.floor(Number(newStock) || 0));

    const created: Product = {
      id,
      name: trimmedName,
      category: newCategory,
      color: newColor,
      colorLabel,
      price: Math.round(numericPrice),
      sizes: newSizes,
      visible: true,
      outOfStock: numericStock === 0,
      stock: numericStock,
      imageUrl: '',
      hasCustomMedia: Boolean(newImageDataUrl),
      description:
        newDescription.trim() ||
        'Pièce TERANGA conçue à Dakar. Matière dense et coupe structurée.',
      fabric: newFabric.trim() || 'Coton lourd',
      fit: newFit.trim() || 'Coupe droite',
      sortOrder: draftProducts.length + 1,
    };

    if (newImageDataUrl) {
      setDraftMedia((prev) => ({ ...prev, [id]: newImageDataUrl }));
    }

    setDraftProducts((prev) => [...prev, created]);
    setNewName('');
    setNewDescription('');
    setNewImageDataUrl('');
    setAddFormError(null);
    setShowAddForm(false);
    setPublishStatus('Nouvel article ajouté au brouillon. Cliquez sur « Enregistrer et publier ».');
  };

  const handleConfirmDelete = (id: string) => {
    setDraftProducts((prev) => prev.filter((p) => p.id !== id));
    setDeletedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setConfirmDeleteId(null);
    setPublishStatus('Article retiré du brouillon. Cliquez sur « Enregistrer et publier » pour appliquer.');
  };

  const handleColorChange = (key: keyof BrandColors, value: string) => {
    const next = { ...draftSettings, [key]: value };
    setDraftSettings(next);
    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      onLivePreviewColors({
        noir: next.noir,
        beige: next.beige,
        blanc: next.blanc,
      });
    }
  };

  const handleResetColors = () => {
    const next: StoreSettings = {
      ...draftSettings,
      ...DEFAULT_BRAND_COLORS,
    };
    setDraftSettings(next);
    onLivePreviewColors(DEFAULT_BRAND_COLORS);
    setPublishStatus('Couleurs d’origine restaurées en aperçu. Publiez pour enregistrer.');
  };

  const handlePublish = async () => {
    if (!user || !isOwner) return;

    const hexRegex = /^#[0-9a-fA-F]{6}$/;
    if (
      !hexRegex.test(draftSettings.noir) ||
      !hexRegex.test(draftSettings.beige) ||
      !hexRegex.test(draftSettings.blanc)
    ) {
      setPublishStatus('Vérifiez que les trois couleurs sont au format #RRGGBB.');
      return;
    }

    if (draftSettings.whatsappNumber.trim().length < 8) {
      setPublishStatus('Indiquez un numéro WhatsApp valide.');
      return;
    }

    setIsPublishing(true);
    setPublishStatus(null);

    try {
      const batch = writeBatch(db);

      // 1. Paramètres globaux de la boutique
      batch.set(doc(db, 'settings', 'store'), {
        noir: draftSettings.noir,
        beige: draftSettings.beige,
        blanc: draftSettings.blanc,
        whatsappNumber: draftSettings.whatsappNumber.trim(),
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });

      // 2. Produits et médias personnalisés
      draftProducts.forEach((product, idx) => {
        const cleanStock = Math.max(0, Math.floor(Number(product.stock) || 0));
        batch.set(doc(db, 'products', product.id), {
          name: product.name.trim().slice(0, 120) || 'Article TERANGA',
          category: product.category,
          color: product.color,
          colorLabel: product.colorLabel.trim().slice(0, 40) || 'Noir',
          price: Math.max(0, Math.round(Number(product.price) || 0)),
          sizes: product.sizes,
          visible: Boolean(product.visible),
          outOfStock: Boolean(product.outOfStock || cleanStock === 0),
          stock: cleanStock,
          imageUrl: (product.imageUrl || '').slice(0, 300),
          hasCustomMedia: Boolean(product.hasCustomMedia && draftMedia[product.id]),
          description: (product.description || '').slice(0, 400),
          fabric: (product.fabric || '').slice(0, 120),
          fit: (product.fit || '').slice(0, 80),
          sortOrder: idx + 1,
          updatedAt: serverTimestamp(),
          updatedBy: user.uid,
        });

        if (product.hasCustomMedia && draftMedia[product.id]) {
          batch.set(doc(db, 'productMedia', product.id), {
            dataUrl: draftMedia[product.id],
            updatedAt: serverTimestamp(),
            updatedBy: user.uid,
          });
        }
      });

      await batch.commit();

      // 3. Suppressions confirmées
      for (const delId of deletedIds) {
        try {
          await deleteDoc(doc(db, 'products', delId));
        } catch {
          // Le document n'existait peut-être pas encore dans Firestore
        }
        try {
          await deleteDoc(doc(db, 'productMedia', delId));
        } catch {
          // Aucun média associé
        }
      }

      setDeletedIds([]);
      setPublishStatus('Modifications enregistrées et publiées pour tous les clients.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products/settings');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--surface-bg)] text-[var(--surface-fg)] overflow-y-auto animate-admin-in teranga-color-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Espace propriétaire TERANGA"
    >
      {/* Barre supérieure Admin */}
      <div className="sticky top-0 z-30 border-b border-[var(--surface-fg)]/20 bg-[var(--surface-bg)] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => {
              onLivePreviewColors({
                noir: settings.noir,
                beige: settings.beige,
                blanc: settings.blanc,
              });
              onClose();
            }}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium hover:opacity-75 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Retour boutique</span>
          </button>
          <span aria-hidden="true" className="opacity-30">|</span>
          <h2 className="font-display font-extrabold text-sm sm:text-base tracking-wide uppercase">
            Espace Admin · TERANGA
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[var(--surface-fg)]/25 text-xs hover:border-[var(--surface-fg)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onLivePreviewColors({
                noir: settings.noir,
                beige: settings.beige,
                blanc: settings.blanc,
              });
              onClose();
            }}
            aria-label="Fermer l'espace admin"
            className="w-10 h-10 inline-flex items-center justify-center border border-[var(--surface-fg)]/25 hover:border-[var(--surface-fg)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 pb-28">
        {!authReady ? (
          <div className="py-20 text-center text-sm opacity-70">
            Vérification de la session propriétaire…
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto my-12 border border-[var(--surface-fg)]/25 p-8 space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--surface-fg)]/65">
                Accès réservé au propriétaire
              </p>
              <h3 className="font-display font-extrabold text-2xl mt-2">
                Connexion Administrateur
              </h3>
              <p className="mt-2 text-sm text-[var(--surface-fg)]/75 leading-relaxed">
                Connectez-vous avec votre compte Google propriétaire pour gérer le catalogue, importer vos photos, ajuster les couleurs et publier vos modifications en direct.
              </p>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium underline underline-offset-4">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] px-6 py-3 bg-[var(--surface-fg)] text-[var(--surface-bg)] text-sm font-medium tracking-wide hover:opacity-90 cursor-pointer"
            >
              Se connecter avec Google
            </button>
          </div>
        ) : !isOwner ? (
          <div className="max-w-md mx-auto my-12 border border-[var(--surface-fg)] p-8 space-y-5">
            <h3 className="font-display font-extrabold text-xl">
              Accès non autorisé
            </h3>
            <p className="text-sm text-[var(--surface-fg)]/80">
              Le compte connecté ({user.email}) n&apos;est pas reconnu comme propriétaire de la boutique TERANGA.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-5 py-3 min-h-[44px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs uppercase tracking-[0.16em] cursor-pointer"
            >
              Changer de compte
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Onglets Admin */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--surface-fg)]/20 pb-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'dashboard', label: 'Tableau de bord' },
                    { id: 'products', label: `Produits (${draftProducts.length})` },
                    { id: 'appearance', label: 'Apparence & WhatsApp' },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 py-2.5 min-h-[42px] text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                          : 'border-[var(--surface-fg)]/25 hover:border-[var(--surface-fg)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-[var(--surface-fg)]/65">
                Connecté : {user.email}
              </span>
            </div>

            {/* ONGLET 1 : TABLEAU DE BORD */}
            {activeTab === 'dashboard' && (
              <div key="tab-dashboard" className="space-y-10 animate-tab-fade">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-t border-l border-[var(--surface-fg)]/20">
                  <div className="p-5 border-r border-b border-[var(--surface-fg)]/20">
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65">
                      Produits
                    </span>
                    <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">
                      {stats.total}
                    </p>
                  </div>
                  <div className="p-5 border-r border-b border-[var(--surface-fg)]/20">
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65">
                      Visibles
                    </span>
                    <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">
                      {stats.visible}
                    </p>
                  </div>
                  <div className="p-5 border-r border-b border-[var(--surface-fg)]/20">
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65">
                      Épuisés
                    </span>
                    <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">
                      {stats.outOfStock}
                    </p>
                  </div>
                  <div className="p-5 border-r border-b border-[var(--surface-fg)]/20">
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65">
                      Avec photo
                    </span>
                    <p className="font-display font-extrabold text-3xl mt-2 tabular-nums">
                      {stats.withPhoto}
                    </p>
                  </div>
                  <div className="p-5 border-r border-b border-[var(--surface-fg)]/20 col-span-2 sm:col-span-1">
                    <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65">
                      Prix moyen
                    </span>
                    <p className="font-display font-extrabold text-2xl mt-2 tabular-nums">
                      {formatCFA(stats.averagePrice)}
                    </p>
                  </div>
                </div>

                {/* Raccourcis */}
                <div>
                  <h3 className="text-xs uppercase tracking-[0.18em] text-[var(--surface-fg)]/65 mb-4">
                    Raccourcis rapides
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('products');
                        setShowAddForm(true);
                      }}
                      className="p-5 border border-[var(--surface-fg)]/25 text-left hover:border-[var(--surface-fg)] transition-colors cursor-pointer"
                    >
                      <span className="font-display font-bold text-base block">
                        + Ajouter un produit
                      </span>
                      <span className="text-xs text-[var(--surface-fg)]/65 mt-1 block">
                        Créer une nouvelle référence
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      className="p-5 border border-[var(--surface-fg)]/25 text-left hover:border-[var(--surface-fg)] transition-colors cursor-pointer"
                    >
                      <span className="font-display font-bold text-base block">
                        Gérer les stocks &amp; photos
                      </span>
                      <span className="text-xs text-[var(--surface-fg)]/65 mt-1 block">
                        Modifier prix, tailles ou rupture
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('appearance')}
                      className="p-5 border border-[var(--surface-fg)]/25 text-left hover:border-[var(--surface-fg)] transition-colors cursor-pointer"
                    >
                      <span className="font-display font-bold text-base block">
                        Couleurs de la marque
                      </span>
                      <span className="text-xs text-[var(--surface-fg)]/65 mt-1 block">
                        Aperçu en direct de la palette
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('appearance')}
                      className="p-5 border border-[var(--surface-fg)]/25 text-left hover:border-[var(--surface-fg)] transition-colors cursor-pointer"
                    >
                      <span className="font-display font-bold text-base block">
                        Numéro WhatsApp
                      </span>
                      <span className="text-xs text-[var(--surface-fg)]/65 mt-1 block">
                        Actuel : {draftSettings.whatsappNumber}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ONGLET 2 : GESTION DES PRODUITS */}
            {activeTab === 'products' && (
              <div key="tab-products" className="space-y-6 animate-tab-fade">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-[var(--surface-fg)]/75">
                    Modifiez les articles ci-dessous puis cliquez sur « Enregistrer et publier » pour mettre à jour la boutique pour tous les clients.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>{showAddForm ? 'Fermer le formulaire' : 'Ajouter un produit'}</span>
                  </button>
                </div>

                {/* Formulaire Ajout produit */}
                {showAddForm && (
                  <form
                    onSubmit={handleCreateProduct}
                    className="border border-[var(--surface-fg)] p-6 space-y-5 bg-[var(--brand-beige)]/15"
                  >
                    <h3 className="font-display font-bold text-lg">
                      Nouvel article TERANGA
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <label htmlFor="new-prod-name" className="block text-xs font-medium mb-1">
                          Nom
                        </label>
                        <input
                          id="new-prod-name"
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="Ex : T-shirt TERANGA"
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="new-prod-cat" className="block text-xs font-medium mb-1">
                          Catégorie
                        </label>
                        <select
                          id="new-prod-cat"
                          value={newCategory}
                          onChange={(e) => setNewCategory(e.target.value as GarmentCategory)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                        >
                          <option value="tshirt">T-shirt</option>
                          <option value="pullover">Pull-over</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="new-prod-color" className="block text-xs font-medium mb-1">
                          Couleur
                        </label>
                        <select
                          id="new-prod-color"
                          value={newColor}
                          onChange={(e) => setNewColor(e.target.value as GarmentColor)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                        >
                          <option value="noir">Noir</option>
                          <option value="beige">Beige</option>
                          <option value="blanc">Blanc</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="new-prod-price" className="block text-xs font-medium mb-1">
                          Prix (F CFA)
                        </label>
                        <input
                          id="new-prod-price"
                          type="number"
                          min={0}
                          step={500}
                          value={newPrice}
                          onChange={(e) => setNewPrice(e.target.value)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm tabular-nums"
                        />
                      </div>

                      <div>
                        <label htmlFor="new-prod-stock" className="block text-xs font-medium mb-1">
                          Quantité en stock
                        </label>
                        <input
                          id="new-prod-stock"
                          type="number"
                          min={0}
                          value={newStock}
                          onChange={(e) => setNewStock(e.target.value)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="new-prod-fabric" className="block text-xs font-medium mb-1">
                          Matière
                        </label>
                        <input
                          id="new-prod-fabric"
                          type="text"
                          value={newFabric}
                          onChange={(e) => setNewFabric(e.target.value)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-prod-fit" className="block text-xs font-medium mb-1">
                          Coupe
                        </label>
                        <input
                          id="new-prod-fit"
                          type="text"
                          value={newFit}
                          onChange={(e) => setNewFit(e.target.value)}
                          className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="new-prod-photo" className="block text-xs font-medium mb-1">
                          Photo (optionnelle)
                        </label>
                        <input
                          id="new-prod-photo"
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleNewProductImage(e.target.files?.[0])}
                          className="w-full text-xs py-2"
                        />
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-medium mb-1.5">Tailles</span>
                      <div className="flex flex-wrap gap-2">
                        {ALL_SIZES.map((s) => {
                          const active = newSizes.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() =>
                                setNewSizes((prev) =>
                                  prev.includes(s)
                                    ? prev.filter((item) => item !== s)
                                    : [...prev, s],
                                )
                              }
                              className={`px-3.5 py-2 min-h-[38px] text-xs font-medium border cursor-pointer ${
                                active
                                  ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                                  : 'border-[var(--surface-fg)]/30'
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="new-prod-desc" className="block text-xs font-medium mb-1">
                        Description courte
                      </label>
                      <input
                        id="new-prod-desc"
                        type="text"
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                        placeholder="Détails sur le tombé, la matière…"
                        className="w-full min-h-[42px] px-3 border border-[var(--surface-fg)]/30 bg-[var(--surface-bg)] text-sm"
                      />
                    </div>

                    {addFormError && (
                      <p role="alert" className="text-xs font-medium underline underline-offset-4">
                        {addFormError}
                      </p>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="submit"
                        className="px-5 py-2.5 min-h-[42px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs font-medium uppercase tracking-[0.14em] cursor-pointer"
                      >
                        Ajouter au brouillon
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="px-4 py-2.5 min-h-[42px] border border-[var(--surface-fg)]/30 text-xs cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>
                  </form>
                )}

                {/* Liste des produits éditables */}
                <div className="space-y-4">
                  {draftProducts.map((product) => {
                    const previewSrc =
                      product.hasCustomMedia && draftMedia[product.id]
                        ? draftMedia[product.id]
                        : product.imageUrl;

                    return (
                      <div
                        key={product.id}
                        className="border border-[var(--surface-fg)]/20 p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-start"
                      >
                        {/* Miniature + Envoi photo */}
                        <div className="md:col-span-3 space-y-2.5">
                          <div className="aspect-[3/4] max-w-[180px] border border-[var(--surface-fg)]/15 overflow-hidden bg-[var(--brand-beige)]/20">
                            <ProductVisual
                              src={previewSrc}
                              alt={`${product.name} ${product.colorLabel}`}
                              category={product.category}
                              color={product.color}
                            />
                          </div>

                          <label className="inline-flex items-center gap-2 px-3 py-2 min-h-[38px] border border-[var(--surface-fg)]/30 text-xs font-medium hover:border-[var(--surface-fg)] cursor-pointer">
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Changer la photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) =>
                                handleImageUpload(product.id, e.target.files?.[0])
                              }
                            />
                          </label>
                        </div>

                        {/* Champs principaux */}
                        <div className="md:col-span-9 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div>
                              <label
                                htmlFor={`name-${product.id}`}
                                className="block text-xs text-[var(--surface-fg)]/65 mb-1"
                              >
                                Nom
                              </label>
                              <input
                                id={`name-${product.id}`}
                                type="text"
                                value={product.name}
                                onChange={(e) =>
                                  updateProductField(product.id, 'name', e.target.value)
                                }
                                className="w-full min-h-[40px] px-3 border border-[var(--surface-fg)]/25 bg-transparent text-sm"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`color-${product.id}`}
                                className="block text-xs text-[var(--surface-fg)]/65 mb-1"
                              >
                                Couleur
                              </label>
                              <input
                                id={`color-${product.id}`}
                                type="text"
                                value={product.colorLabel}
                                onChange={(e) =>
                                  updateProductField(
                                    product.id,
                                    'colorLabel',
                                    e.target.value,
                                  )
                                }
                                className="w-full min-h-[40px] px-3 border border-[var(--surface-fg)]/25 bg-transparent text-sm"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`price-${product.id}`}
                                className="block text-xs text-[var(--surface-fg)]/65 mb-1"
                              >
                                Prix (F CFA)
                              </label>
                              <input
                                id={`price-${product.id}`}
                                type="number"
                                min={0}
                                step={500}
                                value={product.price}
                                onChange={(e) =>
                                  updateProductField(
                                    product.id,
                                    'price',
                                    Number(e.target.value),
                                  )
                                }
                                className="w-full min-h-[40px] px-3 border border-[var(--surface-fg)]/25 bg-transparent text-sm tabular-nums"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`stock-${product.id}`}
                                className="block text-xs text-[var(--surface-fg)]/65 mb-1"
                              >
                                Stock (0 = Épuisé)
                              </label>
                              <input
                                id={`stock-${product.id}`}
                                type="number"
                                min={0}
                                value={product.stock}
                                onChange={(e) => {
                                  const qty = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                  setDraftProducts((prev) =>
                                    prev.map((item) =>
                                      item.id === product.id
                                        ? { ...item, stock: qty, outOfStock: qty === 0 }
                                        : item,
                                    ),
                                  );
                                }}
                                className="w-full min-h-[40px] px-3 border border-[var(--surface-fg)]/25 bg-transparent text-sm tabular-nums"
                              />
                            </div>
                          </div>

                          {/* Tailles */}
                          <div>
                            <span className="block text-xs text-[var(--surface-fg)]/65 mb-1.5">
                              Tailles disponibles
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {ALL_SIZES.map((size) => {
                                const active = product.sizes.includes(size);
                                return (
                                  <button
                                    key={size}
                                    type="button"
                                    onClick={() => toggleProductSize(product.id, size)}
                                    className={`px-3.5 py-1.5 min-h-[36px] text-xs font-medium border cursor-pointer ${
                                      active
                                        ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                                        : 'border-[var(--surface-fg)]/25 opacity-55'
                                    }`}
                                  >
                                    {size}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Visibilité, Rupture & Suppression avec confirmation */}
                          <div className="pt-3 border-t border-[var(--surface-fg)]/15 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-6">
                              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={product.visible}
                                  onChange={(e) =>
                                    updateProductField(
                                      product.id,
                                      'visible',
                                      e.target.checked,
                                    )
                                  }
                                  className="w-4 h-4 accent-[var(--surface-fg)]"
                                />
                                <span>Visible en boutique</span>
                              </label>

                              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={product.outOfStock}
                                  onChange={(e) =>
                                    updateProductField(
                                      product.id,
                                      'outOfStock',
                                      e.target.checked,
                                    )
                                  }
                                  className="w-4 h-4 accent-[var(--surface-fg)]"
                                />
                                <span>Marquer épuisé</span>
                              </label>
                            </div>

                            <div>
                              {confirmDeleteId === product.id ? (
                                <div className="inline-flex items-center gap-2">
                                  <span className="text-xs font-medium">
                                    Supprimer cet article ?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmDelete(product.id)}
                                    className="px-3 py-1.5 min-h-[36px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs font-medium cursor-pointer"
                                  >
                                    Confirmer
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-3 py-1.5 min-h-[36px] border border-[var(--surface-fg)]/30 text-xs cursor-pointer"
                                  >
                                    Annuler
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] border border-[var(--surface-fg)]/25 text-xs hover:border-[var(--surface-fg)] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Supprimer</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ONGLET 3 : APPARENCE & WHATSAPP */}
            {activeTab === 'appearance' && (
              <div key="tab-appearance" className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-tab-fade">
                {/* Couleurs de la marque */}
                <div className="border border-[var(--surface-fg)]/20 p-6 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-lg">
                        Couleurs de la marque (aperçu en direct)
                      </h3>
                      <p className="text-xs text-[var(--surface-fg)]/70 mt-1">
                        Les changements s&apos;appliquent immédiatement sur l&apos;interface avant publication.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetColors}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[var(--surface-fg)]/30 text-xs hover:border-[var(--surface-fg)] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Couleurs d&apos;origine</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {(
                      [
                        { key: 'noir', label: 'Noir principal (origine #000000)' },
                        { key: 'beige', label: 'Beige sable (origine #D4C4A8)' },
                        { key: 'blanc', label: 'Blanc cassé (origine #F4F0E6)' },
                      ] as const
                    ).map((item) => (
                      <div key={item.key} className="flex items-center justify-between gap-4">
                        <label htmlFor={`color-input-${item.key}`} className="text-sm font-medium">
                          {item.label}
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            id={`color-picker-${item.key}`}
                            type="color"
                            value={draftSettings[item.key]}
                            onChange={(e) => handleColorChange(item.key, e.target.value)}
                            aria-label={`Sélecteur ${item.label}`}
                            className="w-10 h-10 border border-[var(--surface-fg)]/30 bg-transparent cursor-pointer"
                          />
                          <input
                            id={`color-input-${item.key}`}
                            type="text"
                            maxLength={7}
                            value={draftSettings[item.key]}
                            onChange={(e) => handleColorChange(item.key, e.target.value)}
                            className="w-24 min-h-[40px] px-2.5 border border-[var(--surface-fg)]/30 bg-transparent text-xs font-mono uppercase"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Numéro WhatsApp */}
                <div className="border border-[var(--surface-fg)]/20 p-6 space-y-5">
                  <div>
                    <h3 className="font-display font-bold text-lg">
                      Réglage du numéro WhatsApp
                    </h3>
                    <p className="text-xs text-[var(--surface-fg)]/70 mt-1">
                      Toutes les commandes validées dans le panier seront envoyées vers ce numéro.
                    </p>
                  </div>

                  <div>
                    <label htmlFor="admin-whatsapp-input" className="block text-xs font-medium mb-1.5">
                      Numéro WhatsApp (avec indicatif +221)
                    </label>
                    <input
                      id="admin-whatsapp-input"
                      type="tel"
                      value={draftSettings.whatsappNumber}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          whatsappNumber: e.target.value,
                        }))
                      }
                      placeholder="+221 77 366 19 92"
                      className="w-full min-h-[44px] px-3.5 border border-[var(--surface-fg)]/30 bg-transparent text-sm"
                    />
                  </div>

                  <p className="text-xs text-[var(--surface-fg)]/65">
                    Lien généré :{' '}
                    <span className="font-mono">
                      https://wa.me/{normalizeWhatsAppDigits(draftSettings.whatsappNumber)}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Barre fixe inférieure : Enregistrer et publier */}
      {isOwner && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--surface-fg)]/20 bg-[var(--surface-bg)] px-4 sm:px-8 py-3.5">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs sm:text-sm min-h-[20px]">
              {publishStatus && (
                <span className="inline-flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{publishStatus}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublish}
              className="px-6 py-3 min-h-[44px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs sm:text-sm font-medium uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPublishing ? 'Publication en cours…' : 'Enregistrer et publier'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
