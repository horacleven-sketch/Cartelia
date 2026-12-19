# Publier Cartelia sur l’App Store (iOS)

⚠️ **Deux limites réelles** : il faut un **Mac avec Xcode** et un compte **Apple Developer Program (99 $/an)**. Je ne peux pas signer ni soumettre l’application à ta place.

---

## 1. Point de conformité à lire avant tout

Apple impose **l’In-App Purchase (StoreKit)** pour les **biens et services numériques** consommés dans l’application.

Dans Cartelia :
- La **carte imprimée** est un bien physique → FedaPay est acceptable.
- La **carte digitale** est un bien numérique → un paiement FedaPay dans l’app iOS risque d’être **refusé en review**.

Trois solutions possibles :

| Option | Description |
|---|---|
| **A. App iOS créateur + achat sur le web** | L’app crée la carte, l’achat se fait dans le navigateur/PWA. Simple, mais l’utilisateur quitte l’app. |
| **B. Cartes imprimées seulement dans l’app iOS** | FedaPay reste utilisable car il s’agit d’un objet physique. Le digital reste vendu sur le web. |
| **C. Ajouter StoreKit** | Brancher les achats natifs Apple pour les cartes digitales (commission Apple 15 à 30 %). Travail supplémentaire. |

👉 Pour une mise en ligne rapide et mondiale, l’option **A** est la plus sûre. Le guide ci-dessous correspond à cette approche.

---

## 2. Pré-requis

- macOS avec **Xcode 15+**
- **Node.js 20+**
- Compte Apple Developer Program
- Une URL publique HTTPS (Vercel) avec `privacy-policy.html`

Sur ton Mac, dans le dossier du projet :

```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```

`capacitor.config.json` est déjà fourni avec `appId: com.cartelia.app` et `iosScheme: capacitor`.

---

## 3. Visuels fournis

| Fichier | Dimensions | Usage |
|---|---|---|
| `appstore/app-icon-1024.png` | 1024 × 1024 | Icône App Store (pas de transparence, pas de coins arrondis) |
| `appstore/screenshot-editor-69.png` | 1290 × 2796 | Capture iPhone 6,9" — éditeur |
| `appstore/screenshot-paiement-69.png` | 1290 × 2796 | Capture iPhone 6,9" — paiement carte |

Ils sont générés par `playstore/generate-visuals.ps1`. Si tu veux supporter l’iPad, ajoute des captures iPad 13" (2064 × 2752) dans App Store Connect.

---

## 4. Configuration dans Xcode

1. Ouvre `ios/App/App.xcworkspace`
2. Sélectionne la cible **App**
3. **Signing & Capabilities** → coche **Automatically manage signing**
4. Choisis ton **Team** Apple Developer
5. Vérifie le **Bundle Identifier** : `com.cartelia.app`
6. **Deployment Target** : iOS 13 ou supérieur
7. Dans `Info.plist`, vérifie `NSAppTransportSecurity` (Capacitor autorise HTTPS)

---

## 5. Soumettre

1. Xcode → **Product → Archive**
2. **Distribute App → App Store Connect → Upload**
3. Va sur https://appstoreconnect.apple.com
4. **My Apps → + → New App** : nom `Cartelia`, bundle ID `com.cartelia.app`, SKU `cartelia-001`
5. Remplis :
   - Description (voir `STORE_LISTING.md`)
   - Mots-clés
   - **Privacy Policy URL** : `https://TON-DOMAINE/privacy-policy.html`
   - Questionnaire **App Privacy** : e-mail, adresse, téléphone, contenu utilisateur, achats
   - Catégorie : Lifestyle ou Business
6. Ajoute les captures et l’icône
7. Sélectionne la version uploadée → **Add for Review**
8. Review Apple : généralement 1 à 3 jours

---

## 6. TestFlight avant publication

Dans App Store Connect → **TestFlight**, ajoute tes testeurs internes, puis externes. Cela permet de vérifier le parcours complet avant la review.

---

## 7. Après publication

- Active la **localisation** de la fiche (français, anglais, espagnol, etc.) dans App Store Connect.
- Vérifie que `PUBLIC_SITE_URL` et les endpoints de `config.js` pointent vers ton domaine HTTPS de production.
- Pour accepter les paiements dans le monde entier, vérifie la liste des pays pris en charge par FedaPay et Gelato.
