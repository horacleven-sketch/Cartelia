# Passer de la démo à l’application réelle (FedaPay — Bénin)

Le mode démo n’est **pas un réglage à cocher** : il s’active automatiquement tant que `config.js` ne contient pas d’URL d’API. Pour encaisser réellement, il faut un compte FedaPay, un déploiement Vercel et les clés dans les variables d’environnement.

## Pourquoi FedaPay
- Disponible au **Bénin** (MTN MoMo, Moov Money, Celtiis) et cartes Visa/Mastercard.
- Mode **sandbox** gratuit pour tester, puis **live** pour encaisser.
- Paiement par page hébergée (redirection) — aucune donnée carte ne touche Cartelia.

## Ce qui se passe quand c’est configuré

| Élément | Mode démo actuel | Mode réel |
|---|---|---|
| Bandeau haut | « Prototype MVP — mode démo » | masqué automatiquement |
| Bouton panier | « Confirmer (démo) » | « Payer maintenant » |
| Paiement | aucun débit | FedaPay Checkout réel (XOF) |
| Impression | aucune commande | commande Gelato après paiement confirmé |

## Les 3 étapes

### 1. FedaPay
1. Crée un compte sur https://fedapay.com puis connecte-toi au dashboard.
2. En mode **sandbox**, récupère ta clé secrète (`sk_sandbox_...`) dans **Paramètres / API**.
3. Pour le live : fournis RCCM/IFU/pièce d’identité pour l’activation du compte, puis utilise la clé live.

### 2. Vercel
Déploie le dossier (voir `DEPLOY.md`). Ajoute dans **Settings → Environment Variables** :

```
FEDAPAY_SECRET_KEY = votre cle secrete sandbox (puis live)
FEDAPAY_ENV        = sandbox   (puis live)
FEDAPAY_WEBHOOK_SECRET = secret du webhook FedaPay
PUBLIC_SITE_URL   = https://ton-domaine.vercel.app
SUPABASE_URL      = https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY = votre cle service role
SUPABASE_BUCKET   = cartelia-artwork
GELATO_API_KEY    = ...
GELATO_PRODUCT_UID = ...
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

### 4. Webhook FedaPay (preuve de paiement)
Dans le dashboard FedaPay → **Webhooks** → créer :
- URL : `https://ton-domaine.vercel.app/api/fedapay-webhook`
- Événements : `transaction.approved`, `transaction.canceled`, `transaction.declined`
- Copie le secret du webhook dans `FEDAPAY_WEBHOOK_SECRET` (Vercel) puis redéploie.

## Tester
En sandbox, utilise les numéros/flux de test fournis par FedaPay. Tant que `FEDAPAY_ENV=sandbox`, aucun vrai argent n’est débité. Passe à `live` uniquement quand tu es prêt à encaisser.

## Ce que je ne peux pas faire à ta place
Je ne peux pas créer ton compte FedaPay, valider tes documents (RCCM/IFU) ni récupérer tes clés. Dès que tu as l’URL Vercel et les variables en place, le script termine le basculement.
