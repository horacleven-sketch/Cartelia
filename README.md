# Cartelia — application de cartes de vœux

Application web (PWA) pour créer des cartes de vœux **digitales et imprimées**, vendues à des **particuliers** et à des **entreprises**.

Paiement par **carte / Mobile Money (FedaPay), moyen principal**, et **Mobile Money en option** (MTN, Orange, Wave). Impression à la demande via **Gelato**, sans stock. Prête à être empaquetée pour le **Google Play Store** via Capacitor.

> Ouvre simplement `index.html` dans un navigateur. Aucune installation n’est nécessaire pour tester.

---

## 1. Fonctionnalités

### Particuliers
- 8 occasions : Noël, Nouvel an, mariage, anniversaire, naissance, remerciements, Saint-Valentin, fêtes.
- Éditeur en direct : texte, message, signature, police, couleurs, photo.
- 6 ambiances décoratives.
- Export PNG, impression/PDF, envoi par e-mail.
- Panier avec quantités : digital 2 000 F CFA / imprimé 3 000 F CFA.
- Adresse de livraison pour les cartes imprimées.

### Entreprises
- Nom, logo, e-mail, message, date d’envoi.
- Import de contacts (`Nom,email`, un par ligne).
- Aperçu personnalisé et compteur de contacts.
- Abonnement 350 000 F CFA/an via FedaPay.

### Paiements
- **Carte / Mobile Money** : FedaPay, sélectionné par défaut, clé secrète côté serveur uniquement.
- **Mobile Money** : option secondaire avec choix de l’opérateur (MTN, Orange Money ou Wave), demande de paiement sur le téléphone puis vérification du statut.
- Mode démo automatique tant que les endpoints ne sont pas configurés.

### Impression
- Upload du visuel vers Supabase Storage (URL publique HTTPS).
- Création de la commande Gelato après paiement confirmé.
- Aucun stock à gérer.

### Mobile / Play Store
- PWA installable (`manifest.webmanifest` + `sw.js`).
- Configuration Capacitor fournie (`capacitor.config.json`).
- Guide complet dans `PLAYSTORE.md`.

---

## 2. Démarrer

Double-clique sur `index.html`, ou sers le dossier avec Python :

```powershell
python -m http.server 8000
```

Puis `http://localhost:8000`.

---

## 3. Configuration

Tout se passe dans `config.js` :

```js
window.CARTELIA_CONFIG = {
  checkoutEndpoint: "https://ton-projet.vercel.app/api/create-checkout-session",
  uploadEndpoint: "https://ton-projet.vercel.app/api/upload-artwork",
  fulfillEndpoint: "https://ton-projet.vercel.app/api/fulfill-order",
  momoEndpoint: "https://ton-projet.vercel.app/api/momo-payment",
  momoStatusEndpoint: "https://ton-projet.vercel.app/api/momo-status",
  momoCurrency: "EUR"
};
```

Tant qu’un endpoint est vide, la fonction correspondante reste en démo.

Copie `.env.example` vers `.env.local` et renseigne les variables (FedaPay, Supabase, Gelato, MoMo).

### Supabase
Exécute `supabase-setup.sql` dans l’éditeur SQL de ton projet. Cela crée :
- le bucket public `cartelia-artwork`,
- la table `momo_payments` pour suivre les paiements Mobile Money.

### FedaPay
- Clé de test `cle-de-test`, carte de test `les numéros de test FedaPay (sandbox)`.
- Succès : `?paid=1&session_id={CHECKOUT_SESSION_ID}`.
- En production, ajoute un webhook `transaction.approved`.

### Gelato
- API v4 : `https://order.gelatoapis.com/v4/orders`.
- Vérifie le `GELATO_PRODUCT_UID` dans ton catalogue (une carte 5×7 est fournie par défaut).
- Les tests sont automatiquement annulés et non expédiés.

### Mobile Money (optionnel)
Trois opérateurs sont sélectionnables dans le panier : **MTN**, **Orange Money** et **Wave**.

- **MTN** : sandbox `https://sandbox.momodeveloper.mtn.com`, environnement `sandbox`. Numéros de test : `56733123453` = succès, `46733123450` = échec.
- **Orange / Wave** : renseigne les variables `ORANGE_*` / `WAVE_*` de `.env.example` avec les URL fournies par ton prestataire.
- Le callback `api/momo-callback.js` reçoit POST/PUT, mais le statut est toujours reconfirmé via l’API de l’opérateur.
- En production : environnement `production`, devise locale (XOF, XAF, GHS…), HTTPS obligatoire pour le callback.
- Si tu ne veux accepter que la carte / Mobile Money, laisse simplement `momoEndpoint` vide dans `config.js` : l’option peut être masquée.

---

## 4. Structure des fichiers

```
index.html                        Interface complète
styles.css                        Design responsive
config.js                         Configuration des endpoints
app.js                            Logique, canvas, panier, paiements
manifest.webmanifest              PWA
sw.js                             Cache hors ligne + config.js toujours fraîche
icon.svg                          Icône source (SVG)
icon-192.png                      Icône PWA Android
apple-touch-icon.png              Icône iOS
playstore/                        Visuels Play Store + script de génération
appstore/                         Icône 1024 et captures iPhone 6,9"
vercel.json                       En-têtes PWA (service worker, manifeste)
privacy-policy.html               Politique de confidentialité
capacitor.config.json             Configuration Android + iOS
PLAYSTORE.md                      Guide Play Store
APPSTORE.md                       Guide App Store
DISTRIBUTION.md                   Stratégie multi-boutiques et limites
STORE_LISTING.md                  Fiches FR/EN prêtes à copier
supabase-setup.sql                SQL Supabase
api/create-checkout-session.js    Paiement FedaPay (transaction + lien)
api/fedapay-webhook.js             Preuve de paiement FedaPay (signature vérifiée)
api/upload-artwork.js             Upload Supabase Storage
api/fulfill-order.js              Commande Gelato
api/momo-payment.js               Initiation MoMo
api/momo-status.js                Statut MoMo
api/momo-callback.js              Callback MoMo
lib/momo-lib.js                   Utilitaires MoMo (hors de api/ pour Vercel)
package.json                      Dépendances
.env.example                      Variables à renseigner
.vercelignore                     Protection des fichiers .env
DEPLOY.md                         Guide de déploiement Vercel
PRODUCTION.md                     Passage du mode démo au mode réel
switch-to-production.ps1          Script de basculement vers ton domaine
```

---

## 5. Chiffres (réalistes)

| Scénario | Revenu annuel |
|---|---|
| 50 entreprises × 590 € | 29 500 € |
| 200 entreprises × 590 € | 118 000 € |
| 1 000 cartes × 3 € de marge | 3 000 € |

Il faut de la prospection : l’application ne vend pas toute seule.

---

## 6. Distribution dans le monde

- **Web / PWA** : déploiement global immédiat sur Vercel, sans review. C’est le canal prioritaire.
- **Android** : `PLAYSTORE.md`, AAB signé, visuels dans `playstore/`.
- **iOS** : `APPSTORE.md`, icône 1024 et captures dans `appstore/`.
- **Autres boutiques** (Amazon, Huawei, Samsung) : voir `DISTRIBUTION.md`.

⚠️ Google et Apple exigent leur paiement intégré pour les **cartes digitales** vendues dans une app native. FedaPay reste valable sur le web et pour les **cartes imprimées**. Voir `DISTRIBUTION.md` pour les stratégies possibles.

---

## 7. Limites actuelles

- Je ne peux pas créer tes comptes de boutiques, signer les bundles ni soumettre les applications à leur place.
- La publication iOS demande un Mac, Xcode et un compte Apple Developer payant.
- L’interface est en français ; les fiches de stores sont fournies en français et en anglais (`STORE_LISTING.md`).
- FedaPay, Gelato et Mobile Money ont chacun des pays pris en charge : vérifie-les avant de promettre une couverture mondiale.
- Le suivi MoMo utilise Supabase comme base légère ; une vraie base de commandes serait à ajouter pour scaler.
- Vérifie toujours le statut côté serveur avant de livrer (déjà fait pour MoMo et FedaPay).
- Le webhook FedaPay est en place ; pense à renseigner `FEDAPAY_WEBHOOK_SECRET` et à l’activer dans le dashboard FedaPay.

---

## 8. Prochaine action

Suis `DEPLOY.md`, puis `DISTRIBUTION.md` pour choisir l’ordre de publication. Je peux aussi ajouter : StoreKit/Play Billing, traduction de l’interface, écrans de suivi de commande, espace client avec historique, pages SEO par occasion ou programme créateurs (70/30).
