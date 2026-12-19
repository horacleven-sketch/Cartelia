# Mettre Cartelia sur le Google Play Store

⚠️ **Je ne peux pas publier à ta place.** La publication demande un compte Google Play Developer (25 €), une clé de signature Android, une fiche store, une politique de confidentialité et une review de Google. En revanche, tout ce qui est préparé ici te permet d’arriver jusqu’au bouton « Publier ».

⚠️ **Règle Google Play** : les biens numériques achetés dans l’app doivent utiliser **Google Play Billing**. FedaPay reste valable pour les cartes physiques et sur le site/PWA. Voir `DISTRIBUTION.md` pour les stratégies.

---

## Option rapide (sans Play Store)

L’application est une **PWA** : sur Android, ouvre le site hébergé dans Chrome puis **⋮ → Ajouter à l’écran d’accueil**. Elle s’installe comme une appli et fonctionne hors ligne grâce à `sw.js`.

---

## Option Play Store (APK/AAB)

### 1. Pré-requis sur ton PC
- Node.js 20+ (https://nodejs.org)
- Android Studio + Android SDK
- JDK 17
- Un compte Google Play Developer

### 2. Installer Capacitor
Dans le dossier du projet :

```powershell
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap sync
```

Le fichier `capacitor.config.json` est déjà fourni (`appId`: `com.cartelia.app`).

### 3. Générer le projet Android

```powershell
npx cap add android
npx cap sync android
npx cap open android
```

Android Studio s’ouvre avec le projet natif.

### 4. Icônes et visuels à fournir

Les visuels sont **déjà générés** dans le dossier `playstore/` :

| Fichier | Dimensions | Usage |
|---|---|---|
| `playstore/icon-512.png` | 512 × 512 | Icône Play Store (`ic_launcher.png`) |
| `playstore/feature-graphic.png` | 1024 × 500 | Bannière de la fiche |
| `playstore/screenshot-editor.png` | 1080 × 1920 | Capture : éditeur de carte |
| `playstore/screenshot-paiement.png` | 1080 × 1920 | Capture : panier et paiement par carte |
| `playstore/icon-maskable-512.png` | 512 × 512 | Icône adaptive maskable |
| `icon-192.png` | 192 × 192 | Icône PWA / launcher |

Ils ont été créés localement par `playstore/generate-visuals.ps1` (PowerShell + System.Drawing, sans dépendance). Le même script génère aussi les visuels iOS dans `appstore/`. Tu peux tout régénérer avec :

```powershell
powershell -ExecutionPolicy Bypass -File .\playstore\generate-visuals.ps1
```

À fournir en plus dans la Play Console :
- Icône adaptive (avant-plan / arrière-plan) si tu veux l’icône Android moderne — `icon.svg` peut servir de base.
- Titre, description, politique de confidentialité et au moins 2 captures (fournies ci-dessus).

### 5. Signer et compiler
Dans Android Studio : **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)**.
Crée un keystore et garde-le précieusement (sans lui, tu ne pourras plus mettre à jour l’appli).

### 6. Publier
1. Va sur https://play.google.com/console
2. Crée une application → **Production → Créer une version**
3. Upload le `.aab`
4. Remplis la fiche, le classement de contenu, la politique de confidentialité
5. Envoie en review → publication sous 1 à 7 jours en général

---

## Important avant publication

- Remplace les URL de test FedaPay / MoMo / Gelato par les URL de production.
- Passe `FEDAPAY_SECRET_KEY`, `MOMO_*` et `GELATO_API_KEY` en mode live.
- Vérifie que `PUBLIC_SITE_URL` pointe vers ton domaine HTTPS.
- Ajoute une politique de confidentialité (obligatoire dès que l’appli collecte e-mail/adresse/téléphone).
- Teste le parcours complet : carte digitale, carte imprimée, paiement carte, paiement Mobile Money.

---

## Résumé de ce qui est prêt

| Élément | Fichier |
|---|---|
| Manifeste PWA | `manifest.webmanifest` |
| Mode hors ligne | `sw.js` |
| Icône source | `icon.svg` |
| Configuration Capacitor | `capacitor.config.json` |
| Guide de publication | `PLAYSTORE.md` (ce fichier) |
