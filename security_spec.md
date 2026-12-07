# Spécification de Sécurité Firestore — TERANGA

## 1. Invariants de Données
1. Seul le propriétaire authentifié avec email vérifié (`mamadoutanou48@gmail.com` ou présent dans `/admins/{uid}`) peut créer, modifier ou supprimer des produits, paramètres ou médias.
2. Les visiteurs non authentifiés peuvent uniquement lire `settings/store`, les produits dont `visible == true`, et les documents individuels `productMedia/{mediaId}` (sans pouvoir lister `settings`, `productMedia` ou `admins`).
3. Tout horodatage `updatedAt` doit correspondre exactement à `request.time`.
4. Tout champ `updatedBy` doit correspondre exactement à `request.auth.uid`.
5. Aucun champ fantôme n'est toléré (`keys().hasOnly(...)` + `affectedKeys().hasOnly(...)`).
6. Les couleurs doivent respecter le format hexadécimal strict `^#[0-9a-fA-F]{6}$` et les IDs `^[a-zA-Z0-9_-]+$` (<= 128 caractères).

## 2. Les 12 Payloads Malveillants ("Dirty Dozen")
1. **Shadow Field Injection** : Création d'un produit avec un champ supplémentaire `isFeatured: true`. -> `PERMISSION_DENIED`
2. **Email Spoofing** : Connexion avec email admin mais `email_verified: false`. -> `PERMISSION_DENIED`
3. **Client Privilege Escalation** : Écriture dans `/admins/{uid}` par un utilisateur connecté. -> `PERMISSION_DENIED`
4. **Hidden Product Scraping** : Requête `list` sur `/products` sans filtre `visible == true` par un non-admin. -> `PERMISSION_DENIED`
5. **Settings Scraping** : Requête `list` sur `/settings` par un visiteur. -> `PERMISSION_DENIED`
6. **ID Poisoning** : Création d'un document `/products/` avec un ID de 500 caractères ou des caractères `/` / `.`. -> `PERMISSION_DENIED`
7. **Timestamp Spoofing** : Envoi d'une date `updatedAt` antérieure/postérieure à `request.time`. -> `PERMISSION_DENIED`
8. **Identity Spoofing** : Envoi de `updatedBy` différent de `request.auth.uid`. -> `PERMISSION_DENIED`
9. **Value Poisoning (Price)** : Modification du prix d'un produit avec un nombre négatif ou une chaîne de caractères. -> `PERMISSION_DENIED`
10. **Color Injection** : Injection de CSS arbitraire (`url(...)`) dans `settings/store.noir`. -> `PERMISSION_DENIED`
11. **Oversized Media Payload** : Envoi d'un `dataUrl` supérieur à 350 Ko ou sans préfixe `data:image/`. -> `PERMISSION_DENIED`
12. **Unbounded Sizes Array** : Envoi d'un tableau `sizes` de 25 éléments. -> `PERMISSION_DENIED`
