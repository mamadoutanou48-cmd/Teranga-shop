import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  Loader2,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatCFA, normalizeWhatsAppDigits } from '../data/defaults';
import { usePrefersReducedMotion } from '../hooks/useMotion';
import { CartItem, CustomerOrderInfo, PaymentMethod } from '../types';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  whatsappNumber: string;
  onClose: () => void;
  onUpdateQuantity: (productId: string, size: CartItem['size'], delta: number) => void;
  onRemoveItem: (productId: string, size: CartItem['size']) => void;
  onClearCart: () => void;
}

interface FormErrors {
  fullName?: string;
  phone?: string;
  district?: string;
}

/**
 * Panier latéral avec pré-visualisation complète du récapitulatif
 * (produits choisis, tailles, quantités, total et message WhatsApp généré)
 * puis confirmation vers WhatsApp (+221 77 366 19 92).
 */
export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  whatsappNumber,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}) => {
  const [customer, setCustomer] = useState<CustomerOrderInfo>({
    fullName: '',
    phone: '',
    district: '',
    paymentMethod: 'wave',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (items.length === 0) {
      setIsPreviewMode(false);
      setSubmittedUrl(null);
    }
  }, [items.length]);

  const totalAmount = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  // Génération dynamique du message WhatsApp en direct
  const dynamicWhatsAppMessage = useMemo(() => {
    const lines = items.map(
      (item, index) =>
        `${index + 1}. ${item.name} (${item.colorLabel}) · Taille ${item.size} × ${item.quantity} = ${formatCFA(item.price * item.quantity)}`,
    );

    const paymentLabel =
      customer.paymentMethod === 'wave' ? 'Wave' : 'Paiement à la livraison';

    return [
      'Bonjour TERANGA, je souhaite passer commande :',
      '',
      ...lines,
      '',
      `Total : ${formatCFA(totalAmount)}`,
      `Paiement : ${paymentLabel}`,
      '',
      `Nom : ${customer.fullName.trim() || '(à compléter)'}`,
      `Téléphone : ${customer.phone.trim() || '(à compléter)'}`,
      `Quartier : ${customer.district.trim() || '(à compléter)'}`,
    ].join('\n');
  }, [items, totalAmount, customer]);

  const waDigits = normalizeWhatsAppDigits(whatsappNumber);
  const dynamicWhatsAppUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    dynamicWhatsAppMessage,
  )}`;

  if (!isOpen) return null;

  const validateForm = (): boolean => {
    const nextErrors: FormErrors = {};

    if (customer.fullName.trim().length < 2) {
      nextErrors.fullName = 'Veuillez saisir votre nom complet.';
    }

    const phoneDigits = customer.phone.replace(/\D/g, '');
    if (phoneDigits.length < 8) {
      nextErrors.phone =
        'Veuillez entrer un numéro de téléphone valide (ex. 77 000 00 00).';
    }

    if (customer.district.trim().length < 2) {
      nextErrors.district = 'Indiquez votre quartier de livraison à Dakar.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleOpenPreview = () => {
    if (items.length === 0) return;
    if (validateForm()) {
      setIsPreviewMode(true);
    }
  };

  const handleConfirmAndOrderWhatsApp = () => {
    if (items.length === 0 || isSendingWhatsApp) return;
    if (!validateForm()) {
      setIsPreviewMode(false);
      return;
    }

    const launchWhatsApp = () => {
      setIsSendingWhatsApp(false);
      setSubmittedUrl(dynamicWhatsAppUrl);

      // Ouvre WhatsApp proprement via un lien natif sans window.open
      const anchor = document.createElement('a');
      anchor.href = dynamicWhatsAppUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    };

    if (reducedMotion) {
      launchWhatsApp();
      return;
    }

    setIsSendingWhatsApp(true);
    window.setTimeout(launchWhatsApp, 220);
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(dynamicWhatsAppMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[var(--brand-noir)]/65 backdrop-blur-[2px] animate-backdrop-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Panier et pré-visualisation de commande WhatsApp"
    >
      <aside
        className="w-full max-w-lg h-full bg-[var(--surface-bg)] text-[var(--surface-fg)] border-l border-[var(--surface-fg)]/20 flex flex-col animate-drawer-in teranga-color-surface"
        onClick={(e) => e.stopPropagation()}
      >
        {/* En-tête du tiroir */}
        <div className="px-5 sm:px-6 h-16 border-b border-[var(--surface-fg)]/15 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display font-extrabold text-xl tracking-tight">
              {isPreviewMode ? 'Pré-visualisation' : 'Votre panier'}
            </h2>
            <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65 tabular-nums">
              {totalCount} {totalCount > 1 ? 'articles' : 'article'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="w-10 h-10 inline-flex items-center justify-center border border-transparent hover:border-[var(--surface-fg)]/30 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sélecteur d'étape Panier / Pré-visualisation quand des articles sont présents */}
        {items.length > 0 && (
          <div className="px-5 sm:px-6 py-2.5 border-b border-[var(--surface-border)] grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPreviewMode(false)}
              className={`teranga-radius-control min-h-[38px] px-3 text-xs uppercase tracking-[0.14em] border transition-colors cursor-pointer ${
                !isPreviewMode
                  ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] border-[var(--brand-accent)] font-semibold'
                  : 'border-[var(--surface-border-strong)] hover:border-[var(--surface-fg)]'
              }`}
            >
              1. Panier &amp; Coordonnées
            </button>
            <button
              type="button"
              onClick={() => setIsPreviewMode(true)}
              className={`teranga-radius-control min-h-[38px] px-3 text-xs uppercase tracking-[0.14em] border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isPreviewMode
                  ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] border-[var(--brand-accent)] font-semibold'
                  : 'border-[var(--surface-border-strong)] hover:border-[var(--surface-fg)]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2. Récapitulatif</span>
            </button>
          </div>
        )}

        {/* Corps scrollable */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
          {items.length === 0 ? (
            <div className="py-16 text-center border border-[var(--surface-fg)]/15 p-8">
              <p className="font-display font-bold text-lg">
                Votre panier est vide.
              </p>
              <p className="mt-2 text-sm text-[var(--surface-fg)]/70">
                Sélectionnez un T-shirt ou un Pull-over dans la collection pour commander en un clic sur WhatsApp.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-3 min-h-[44px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs uppercase tracking-[0.16em] cursor-pointer"
              >
                Voir la collection
              </button>
            </div>
          ) : isPreviewMode ? (
            /* VUE PRÉ-VISUALISATION COMPLÈTE DU PANIER */
            <div className="space-y-6 animate-tab-fade">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setIsPreviewMode(false)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] hover:opacity-75 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Modifier le panier</span>
                </button>
                <span className="text-xs text-[var(--surface-fg)]/65">
                  Destinataire : {whatsappNumber}
                </span>
              </div>

              {/* Récapitulatif tabulaire des produits choisis avec tailles et total */}
              <div className="border border-[var(--surface-fg)]/25">
                <div className="px-4 py-3 border-b border-[var(--surface-fg)]/15 bg-[var(--brand-beige)]/25 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-[0.16em]">
                    Récapitulatif des articles
                  </h3>
                  <span className="text-xs tabular-nums">
                    {totalCount} {totalCount > 1 ? 'pièces' : 'pièce'}
                  </span>
                </div>

                <ul className="divide-y divide-[var(--surface-fg)]/15">
                  {items.map((item) => (
                    <li
                      key={`${item.productId}-${item.size}`}
                      className="px-4 py-3.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-display font-bold truncate">
                          {item.name} — {item.colorLabel}
                        </p>
                        <p className="text-xs text-[var(--surface-fg)]/70 mt-0.5 tabular-nums">
                          Taille {item.size} · Quantité {item.quantity} × {formatCFA(item.price)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                        {formatCFA(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="px-4 py-4 border-t border-[var(--surface-fg)]/20 flex items-baseline justify-between bg-[var(--brand-beige)]/15">
                  <span className="text-xs uppercase tracking-[0.16em] font-medium">
                    Total à régler
                  </span>
                  <span className="font-display font-extrabold text-xl tabular-nums">
                    {formatCFA(totalAmount)}
                  </span>
                </div>
              </div>

              {/* Coordonnées résumées */}
              <div className="border border-[var(--surface-fg)]/20 p-4 space-y-2 text-sm">
                <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/65 mb-2">
                  Livraison &amp; Paiement
                </h3>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--surface-fg)]/65">Client</span>
                  <span className="font-medium text-right">
                    {customer.fullName.trim() || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--surface-fg)]/65">Téléphone</span>
                  <span className="font-medium tabular-nums text-right">
                    {customer.phone.trim() || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--surface-fg)]/65">Quartier</span>
                  <span className="font-medium text-right">
                    {customer.district.trim() || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--surface-fg)]/65">Paiement</span>
                  <span className="font-medium text-right">
                    {customer.paymentMethod === 'wave' ? 'Wave' : 'À la livraison'}
                  </span>
                </div>
              </div>

              {/* Aperçu exact du message WhatsApp pré-rempli */}
              <div className="border border-[var(--surface-fg)]/20 p-4 space-y-2.5 bg-[var(--brand-beige)]/15">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/70">
                    Aperçu du message WhatsApp
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs underline underline-offset-4 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>Copier</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="text-xs whitespace-pre-wrap font-body leading-relaxed text-[var(--surface-fg)]/90">
                  {dynamicWhatsAppMessage}
                </pre>
              </div>

              {/* Bouton principal demandé avec état de chargement court */}
              <button
                type="button"
                disabled={isSendingWhatsApp}
                onClick={handleConfirmAndOrderWhatsApp}
                className="teranga-radius-control w-full min-h-[50px] px-6 py-3.5 bg-[var(--brand-accent)] text-[var(--accent-fg)] text-sm font-semibold tracking-wide hover:opacity-90 disabled:opacity-75 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSendingWhatsApp ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Préparation WhatsApp…</span>
                  </>
                ) : (
                  <span>Confirmer et commander sur WhatsApp</span>
                )}
              </button>

              {submittedUrl && (
                <div className="border border-[var(--surface-fg)] p-4 space-y-3 bg-[var(--brand-beige)]/25">
                  <p className="text-xs font-medium">
                    Votre message est prêt pour le {whatsappNumber}.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={submittedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[var(--surface-fg)] text-[var(--surface-bg)] text-xs font-medium"
                    >
                      <span>Ouvrir WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        onClearCart();
                        setSubmittedUrl(null);
                      }}
                      className="px-3 py-2 min-h-[40px] text-xs underline underline-offset-4 cursor-pointer"
                    >
                      Vider le panier
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* VUE PANIER & FORMULAIRE */
            <>
              {/* Liste des articles (insertion en fondu) */}
              <ul className="divide-y divide-[var(--surface-fg)]/15 border-t border-b border-[var(--surface-fg)]/15">
                {items.map((item) => (
                  <li
                    key={`${item.productId}-${item.size}`}
                    className="py-4 flex gap-4 items-start animate-cart-line"
                  >
                    <div className="w-20 aspect-[3/4] border border-[var(--surface-fg)]/15 shrink-0 overflow-hidden bg-[var(--brand-beige)]/20">
                      <ProductVisual
                        src={item.imageUrl}
                        alt={`${item.name} ${item.colorLabel}`}
                        category={item.category}
                        color={
                          item.colorLabel.toLowerCase().includes('noir')
                            ? 'noir'
                            : item.colorLabel.toLowerCase().includes('beige')
                              ? 'beige'
                              : 'blanc'
                        }
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display font-bold text-sm sm:text-base">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[var(--surface-fg)]/65 mt-0.5">
                            {item.colorLabel} · Taille {item.size}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId, item.size)}
                          aria-label={`Retirer ${item.name} taille ${item.size}`}
                          className="p-1.5 text-[var(--surface-fg)]/60 hover:text-[var(--surface-fg)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-4">
                        <div className="inline-flex items-center border border-[var(--surface-fg)]/25">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.productId, item.size, -1)
                            }
                            aria-label="Diminuer la quantité"
                            className="w-9 h-9 inline-flex items-center justify-center hover:bg-[var(--brand-beige)]/30 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-9 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.productId, item.size, 1)
                            }
                            aria-label="Augmenter la quantité"
                            className="w-9 h-9 inline-flex items-center justify-center hover:bg-[var(--brand-beige)]/30 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-semibold tabular-nums">
                          {formatCFA(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Récapitulatif compact en direct */}
              <div className="border border-[var(--surface-fg)]/20 p-4 space-y-2 bg-[var(--brand-beige)]/15">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.16em] text-[var(--surface-fg)]/70">
                    Récapitulatif ({totalCount} {totalCount > 1 ? 'articles' : 'article'})
                  </span>
                  <span className="font-display font-extrabold text-xl tabular-nums">
                    {formatCFA(totalAmount)}
                  </span>
                </div>
                <p className="text-xs text-[var(--surface-fg)]/75 leading-relaxed">
                  {items
                    .map((i) => `${i.quantity}× ${i.name} ${i.colorLabel} (${i.size})`)
                    .join(' · ')}
                </p>
              </div>

              {/* Formulaire de livraison */}
              <form
                id="whatsapp-order-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConfirmAndOrderWhatsApp();
                }}
                noValidate
                className="space-y-4 pt-2 border-t border-[var(--surface-fg)]/15"
              >
                <h3 className="text-xs uppercase tracking-[0.18em] text-[var(--surface-fg)]/70">
                  Coordonnées de livraison
                </h3>

                <div>
                  <label htmlFor="order-fullname" className="block text-xs font-medium mb-1.5">
                    Nom complet
                  </label>
                  <input
                    id="order-fullname"
                    type="text"
                    required
                    value={customer.fullName}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, fullName: e.target.value }));
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="Ex : Moussa Diop"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--surface-fg)]/30 bg-transparent text-sm focus:border-[var(--surface-fg)] focus:outline-none"
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1.5 text-xs font-medium underline underline-offset-4">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="order-phone" className="block text-xs font-medium mb-1.5">
                    Téléphone
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    value={customer.phone}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, phone: e.target.value }));
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="Ex : 77 366 19 92"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--surface-fg)]/30 bg-transparent text-sm focus:border-[var(--surface-fg)] focus:outline-none"
                  />
                  {errors.phone && (
                    <p role="alert" className="mt-1.5 text-xs font-medium underline underline-offset-4">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="order-district" className="block text-xs font-medium mb-1.5">
                    Quartier de livraison
                  </label>
                  <input
                    id="order-district"
                    type="text"
                    required
                    value={customer.district}
                    onChange={(e) => {
                      setCustomer((prev) => ({ ...prev, district: e.target.value }));
                      if (errors.district) setErrors((prev) => ({ ...prev, district: undefined }));
                    }}
                    placeholder="Ex : Almadies, Plateau, Mermoz, Sacré-Cœur…"
                    className="w-full min-h-[44px] px-3.5 py-2.5 border border-[var(--surface-fg)]/30 bg-transparent text-sm focus:border-[var(--surface-fg)] focus:outline-none"
                  />
                  {errors.district && (
                    <p role="alert" className="mt-1.5 text-xs font-medium underline underline-offset-4">
                      {errors.district}
                    </p>
                  )}
                </div>

                <fieldset className="pt-2">
                  <legend className="block text-xs font-medium mb-2">
                    Mode de paiement
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(
                      [
                        { id: 'wave', label: 'Wave' },
                        { id: 'livraison', label: 'À la livraison' },
                      ] as { id: PaymentMethod; label: string }[]
                    ).map((option) => {
                      const active = customer.paymentMethod === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            setCustomer((prev) => ({
                              ...prev,
                              paymentMethod: option.id,
                            }))
                          }
                          aria-pressed={active}
                          className={`min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--surface-fg)] text-[var(--surface-bg)] border-[var(--surface-fg)]'
                              : 'border-[var(--surface-fg)]/25 hover:border-[var(--surface-fg)]'
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="teranga-radius-control w-full min-h-[46px] px-5 py-3 border border-[var(--surface-border-strong)] text-xs sm:text-sm font-medium tracking-wide hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                  >
                    Pré-visualiser le récapitulatif
                  </button>

                  <button
                    type="submit"
                    disabled={isSendingWhatsApp}
                    className="teranga-radius-control w-full min-h-[50px] px-6 py-3.5 bg-[var(--brand-accent)] text-[var(--accent-fg)] text-sm font-semibold tracking-wide hover:opacity-90 disabled:opacity-75 transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSendingWhatsApp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Préparation WhatsApp…</span>
                      </>
                    ) : (
                      <span>Confirmer et commander sur WhatsApp</span>
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  );
};
