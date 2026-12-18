# Passer de la démo à l’application réelle

Le mode démo n’est **pas un réglage à cocher** : il s’active automatiquement tant que `config.js` ne contient pas d’URL d’API. Pour le supprimer définitivement, il faut **3 choses** que je ne peux pas posséder à ta place : un compte Stripe, un déploiement Vercel et les clés dans les variables d’environnement.

## Ce qui se passe quand c’est configuré

| Élément | Mode démo actuel | Mode réel |
|---|---|---|
| Bandeau haut | « Prototype MVP — mode démo » | masqué automatiquement |
| Bouton panier | « Confirmer (démo) » | « Payer avec Stripe » |
| Mobile Money | masqué | affiché si `momoEndpoint` est rempli |
| Paiement | aucun débit | Stripe Checkout réel |
| Impression | aucune commande | commande Gelato après paiement confirmé |

## Les 3 étapes

### 1. Stripe
Crée un compte sur https://dashboard.stripe.com/register, récupère la clé secrète (`cle-de-test` pour tester, `cle-live` pour encaisser).

### 2. Vercel
Déploie le dossier (voir `DEPLOY.md`). Ajoute dans **Settings → Environment Variables** :

```
STRIPE_SECRET_KEY = cle-de-test
PUBLIC_SITE_URL   = https://ton-domaine.vercel.app
SUPABASE_URL      = https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY = cle-service-role
SUPABASE_BUCKET   = cartelia-artwork
GELATO_API_KEY    = ...
GELATO_PRODUCT_UID = ...
STRIPE_WEBHOOK_SECRET = secret-de-signature   (après création du webhook)
```

Exécute aussi `supabase-setup.sql` dans Supabase.

### 3. Basculer l’application

Quand ton URL Vercel est connue :

```powershell
powershell -ExecutionPolicy Bypass -File .\switch-to-production.ps1
```

Le script demande l’URL, remplit `config.js`, met à jour l’image de partage dans `index.html`, puis pousse :

```powershell
git add config.js index.html
git commit -m "Activation du mode reel"
git push
```

Le bandeau démo disparaît et le bouton devient « Payer avec Stripe ».

## Tester

Carte de test Stripe : `4242 4242 4242 4242`. Tant que tu utilises `cle-de-test`, aucun vrai argent n’est débité. Passe à `cle-live` uniquement quand tu es prêt à encaisser.

## Ce que je ne peux pas faire à ta place

Je ne peux pas créer ton compte Stripe, choisir tes clés, ni valider ton identité auprès de Stripe. Ces étapes sont obligatoires pour qu’un paiement réel existe. Dès que tu as l’URL Vercel et les variables en place, le script ci-dessus termine le basculement.
