# Distribuer Cartelia partout

Je ne peux pas créer tes comptes ni publier à ta place, mais tous les fichiers sont préparés pour chaque canal.

---

## 1. La couverture maximale, sans attendre de review

### Web / PWA — disponible immédiatement dans le monde entier
C’est le canal le plus rapide et le plus large.

- Déploie sur Vercel (`DEPLOY.md`) : réseau CDN global, HTTPS automatique.
- Sur **Windows, macOS, Android, iOS, Linux** : ouvre l’URL dans le navigateur.
- Sur Android : **⋮ → Ajouter à l’écran d’accueil**.
- Sur iOS Safari : **Partager → Sur l’écran d’accueil**.
- Fonctionne hors ligne grâce à `sw.js`.

Fichiers : `manifest.webmanifest`, `sw.js`, `icon-192.png`, `apple-touch-icon.png`, `playstore/icon-512.png`, `playstore/icon-maskable-512.png`.

`vercel.json` force le service worker et le manifeste à être servis avec les bons en-têtes.

---

## 2. Boutiques — état du prêt-à-publier

| Canal | Compte requis | Fichiers prêts | Blocage réel |
|---|---|---|---|
| **Google Play Store** | Google Play Developer (25 $ unique) | `PLAYSTORE.md`, `capacitor.config.json`, 4 PNG + script | Google Play Billing obligatoire pour les **cartes digitales** |
| **Apple App Store** | Apple Developer (99 $/an) + Mac/Xcode | `APPSTORE.md`, icône 1024, captures 1290×2796 | In-App Purchase obligatoire pour les **cartes digitales** |
| **Amazon Appstore** | Amazon Developer (gratuit) | `.aab`/`.apk` Capacitor | Amazon IAP pour les biens numériques |
| **Huawei AppGallery** | AppGallery Connect | projet Capacitor Android | HMS + Huawei IAP, pas de services Google |
| **Samsung Galaxy Store** | Samsung Developer | projet Capacitor Android | Samsung IAP pour le numérique |
| **PWA / Web** | Aucun | déploiement Vercel | Aucun |

---

## 3. Règle importante sur les paiements

Google et Apple imposent leur système de paiement intégré pour les **biens numériques** achetés **dans l’application** :

- ✅ **Carte imprimée** = objet physique → FedaPay / Mobile Money acceptés.
- ⚠️ **Carte digitale** = bien numérique → nécessite Google Play Billing / Apple In-App Purchase dans une app native.

Conséquence pratique :

| Stratégie | Ce que tu fais |
|---|---|
| **Recommandée** | Applications natives = **créateur + cartes imprimées**. Achat des cartes digitales sur le site/PWA. |
| Alternative | Ajouter StoreKit (iOS) et Play Billing (Android) pour vendre les cartes digitales nativement, avec commission 15–30 %. |
| PWA seule | Aucune restriction de store, FedaPay fonctionne normalement sur le web. |

Les functions FedaPay actuelles restent valables pour le **web** et pour les **cartes physiques** dans les apps.

---

## 4. Limites géographiques à connaître

- **FedaPay** n’est pas disponible dans tous les pays. Vérifie la liste des pays pris en charge avant de promettre « partout ».
- **Mobile Money** dépend de l’opérateur : MTN, Orange Money et Wave ne couvrent pas les mêmes zones.
- **Gelato** imprime et expédie selon son catalogue de pays/produits : vérifie le `GELATO_PRODUCT_UID` et les zones de livraison.
- **App Store / Play Store** sont accessibles dans la plupart des pays, mais les prix et moyens de paiement varient selon la boutique.

Pour une ouverture réellement mondiale, la **PWA sur Vercel** est donc le canal prioritaire : elle n’a aucune de ces contraintes de review.

---

## 5. Fiche de store localisée

`STORE_LISTING.md` contient des textes prêts à copier en français et en anglais, avec titres, descriptions et mots-clés. Pense à traduire aussi l’interface plus tard si tu veux viser tous les marchés.

---

## 6. Ordre conseillé

1. Déployer sur Vercel et tester les paiements (`DEPLOY.md`).
2. Diffuser le lien PWA partout (site, réseaux sociaux, QR code).
3. Soumettre l’APK/AAB Android en annonçant surtout les **cartes imprimées**.
4. Soumettre l’iOS avec la stratégie **créateur + achat web**.
5. Ajouter les autres boutiques une fois les ventes validées.
