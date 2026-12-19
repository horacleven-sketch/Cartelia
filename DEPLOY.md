# Déployer Cartelia sur Vercel

Ce guide part du dossier tel qu’il est : **aucune installation locale n’est nécessaire** si tu passes par GitHub + le dashboard Vercel.

---

## 0. Ce qui est prêt dans le projet

- `api/create-checkout-session.js` → FedaPay (carte / Mobile Money, moyen principal)
- `api/upload-artwork.js` → upload du visuel vers Supabase Storage
- `api/fulfill-order.js` → commande Gelato après paiement confirmé
- `api/momo-*.js` → Mobile Money (optionnel)
- `lib/momo-lib.js` → code partagé, **volontairement hors de `api/`** (sinon Vercel le traiterait comme une fonction et le déploiement échouerait)
- `package.json` → dépendance `fedapay`

`.vercelignore` empêche les fichiers `.env*` d’être envoyés sur Vercel.

---

## 1. Créer le dépôt GitHub

Le dossier n’est pas encore un dépôt Git. Sur ton PC :

```powershell
cd "C:\Users\ADMIN\Documents\Projet par défaut"
git init
git add .
git commit -m "Cartelia - FedaPay, Gelato, Mobile Money, PWA"
```

Crée ensuite un dépôt vide sur https://github.com/new (sans README ni licence), puis :

```powershell
git remote add origin https://github.com/TON_COMPTE/cartelia.git
git branch -M main
git push -u origin main
```

> Vérifie avant le `git add` que `.env.local` n’existe pas ou est bien ignoré (voir `.gitignore`).

---

## 2. Importer dans Vercel

1. Va sur https://vercel.com/new
2. **Import Git Repository** → choisis `cartelia`
3. Framework Preset : **Other** (ou laisse Vercel détecter « Static »)
4. Root Directory : **.** (racine)
5. Build Command : **laisser vide** — Command Output Directory : **laisser vide**
6. Clique sur **Deploy**

Tu obtiens une URL du type `https://cartelia-xxxx.vercel.app`.

**Alternative sans GitHub** : installer Node.js, puis dans le dossier :

```powershell
npm install -g vercel
vercel --prod
```

---

## 3. Variables d’environnement (Vercel)

Dans **Project → Settings → Environment Variables**, ajoute **toutes** ces variables (Environment : Production + Preview + Development) :

| Variable | Valeur |
|---|---|
| `FEDAPAY_SECRET_KEY` | `cle-de-test` (puis `cle-live` en production) |
| `FEDAPAY_WEBHOOK_SECRET` | `secret-de-signature` (secret récupéré après création du webhook, voir étape 7) |
| `PUBLIC_SITE_URL` | `https://cartelia-xxxx.vercel.app` **sans slash final** |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | `cle-service-role` |
| `SUPABASE_BUCKET` | `cartelia-artwork` |
| `GELATO_API_KEY` | ta clé API Gelato |
| `GELATO_PRODUCT_UID` | UID d’une carte 5×7" de ton catalogue |

Pour Mobile Money (uniquement si tu actives l’option) :

| Variable | Valeur |
|---|---|
| `MOMO_BASE_URL` | `https://sandbox.momodeveloper.mtn.com` |
| `MOMO_TOKEN_PATH` | `/collection/token/` |
| `MOMO_SUBSCRIPTION_KEY` | clé Collection MTN |
| `MOMO_API_USER` | UUID de l’API user |
| `MOMO_API_KEY` | clé de l’API user |
| `MOMO_TARGET_ENVIRONMENT` | `sandbox` puis `production` |
| `MOMO_CURRENCY` | `EUR` (ou devise locale) |
| `MOMO_CALLBACK_URL` | `https://cartelia-xxxx.vercel.app/api/momo-callback` |
| `ORANGE_PAYMENT_URL`, `ORANGE_STATUS_URL_TEMPLATE`, `ORANGE_API_KEY` | si Orange Money |
| `WAVE_PAYMENT_URL`, `WAVE_STATUS_URL_TEMPLATE`, `WAVE_API_KEY` | si Wave |

⚠️ **Ne jamais mettre ces valeurs dans `config.js`** : seul le navigateur y a accès. La clé secrète FedaPay reste côté serveur.

Après ajout des variables, **Redeploy** le projet (Deployments → ⋮ → Redeploy).

---

## 4. Supabase (impression + suivi MoMo)

1. Crée un projet sur https://supabase.com
2. Ouvre **SQL Editor** → **New query**
3. Colle tout le contenu de `supabase-setup.sql` → **Run**
4. Récupère :
   - **Project URL** → `SUPABASE_URL`
   - **Settings → API → service_role secret** → `SUPABASE_SERVICE_ROLE_KEY`

Cela crée le bucket public `cartelia-artwork` et la table `momo_payments`.

---

## 5. Renseigner `config.js`

Remplace les valeurs vides par tes URL Vercel :

```js
window.CARTELIA_CONFIG = {
  checkoutEndpoint: "https://cartelia-xxxx.vercel.app/api/create-checkout-session",
  uploadEndpoint: "https://cartelia-xxxx.vercel.app/api/upload-artwork",
  fulfillEndpoint: "https://cartelia-xxxx.vercel.app/api/fulfill-order",
  momoEndpoint: "https://cartelia-xxxx.vercel.app/api/momo-payment",
  momoStatusEndpoint: "https://cartelia-xxxx.vercel.app/api/momo-status",
  momoCurrency: "EUR",
  fedapayPublishableKey: "",
  siteUrl: "https://cartelia-xxxx.vercel.app"
};
```

Si tu veux **uniquement la carte / Mobile Money**, laisse `momoEndpoint` et `momoStatusEndpoint` vides : l’option Mobile Money sera masquée automatiquement.

Remplace aussi `https://cartelia.vercel.app/playstore/feature-graphic.png` dans la balise `og:image` de `index.html` par ton vrai domaine : c’est l’image affichée lors des partages sur les réseaux sociaux.

Puis `git add config.js index.html && git commit && git push` pour redéployer.

> Le service worker force `config.js` à être rechargé depuis le réseau, donc tu n’auras pas besoin de vider le cache manuellement.

---

## 6. Tester le parcours complet

1. Ouvre `https://cartelia-xxxx.vercel.app`
2. Crée une carte → **Ajouter au panier**
3. **`Confirmer (démo)`** doit être devenu **« Payer avec FedaPay »**
4. Renseigne l’e-mail et, pour une carte imprimée, l’adresse de livraison
5. Paie avec `les numéros de test FedaPay (sandbox)`, n’importe quelle date future et CVC
6. Tu dois revenir sur `?paid=1&session_id=...`, voir « Paiement confirmé » et le panier vidé
7. Vérifie dans FedaPay Dashboard → **Payments** que le paiement de test apparaît
8. Vérifie dans Supabase → **Storage** que le visuel a été uploadé
9. Vérifie dans Gelato que la commande de test est créée (les tests ne sont pas expédiés)

Annuler un paiement doit conserver le panier (`?canceled=1`).

---

## 7. Passer en production

1. FedaPay : remplace `cle-de-test` par `cle-live`, complète les informations du compte
2. Crée le **webhook** :
   - Dashboard FedaPay → **Developers → Webhooks → Add endpoint**
   - URL : `https://cartelia-xxxx.vercel.app/api/fedapay-webhook`
   - Événements : `transaction.approved`, `transaction.approved`, `transaction.canceled`, `transaction.declined`
   - Récupère le **signing secret** (`secret-de-signature`) et mets-le dans `FEDAPAY_WEBHOOK_SECRET`
   - Redéploie Vercel
   - Vérifie dans Supabase → **Table editor → fedapay_payments** qu’une ligne apparaît après un paiement de test
3. Gelato : passe en clé live et vérifie le `GELATO_PRODUCT_UID`
4. MTN / Orange / Wave : environnement `production`, devise locale, callback HTTPS
5. Ajoute ton domaine personnalisé dans Vercel → **Settings → Domains**, puis mets à jour `PUBLIC_SITE_URL`

⚠️ Le retour `?paid=1` n’est qu’un retour navigateur : en production, c’est le webhook (`api/fedapay-webhook.js`) qui enregistre la preuve de paiement dans `fedapay_payments`. La fonction `fulfill-order.js` revérifie aussi la session auprès de FedaPay avant de lancer l’impression.

---

## 8. Ensuite

Une fois l’URL publique en ligne, tu peux :
- l’ouvrir dans Chrome Android → **⋮ → Ajouter à l’écran d’accueil** (PWA),
- ou suivre `PLAYSTORE.md` pour publier l’`.aab` signé.
