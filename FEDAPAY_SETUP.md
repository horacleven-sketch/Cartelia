# Créer ton compte FedaPay (Bénin)

FedaPay permet d’encaisser au Bénin via **MTN MoMo, Moov Money, Celtiis** et cartes Visa/Mastercard. Le mode sandbox est gratuit.

## 1. Créer le compte
1. Ouvre https://fedapay.com et clique sur **Créer un compte** (ou dashboard sandbox : https://sandbox.fedapay.com/register).
2. Renseigne ton e-mail, nom, mot de passe et vérifie ton e-mail.

## 2. Tester en sandbox (sans argent réel)
1. Connecte-toi au dashboard **sandbox**.
2. Va dans **API / Intégration** (ou Paramètres → Clés API).
3. Copie la **clé secrète sandbox** (commence par `sk_sandbox_...`).
4. Ne la colle pas dans le chat, ne la mets pas dans `config.js`. Elle ira dans Vercel.

Variables Vercel pour tester :
```
FEDAPAY_SECRET_KEY = ta clé secrète sandbox
FEDAPAY_ENV        = sandbox
PUBLIC_SITE_URL    = https://ton-domaine.vercel.app
```

## 3. Passer en live (vrai argent)
Pour encaisser réellement, FedaPay demande l’activation du compte Live avec justificatifs (personne/entreprise) :
- pièce d’identité du responsable,
- RCCM / IFU selon ton statut (voir dashboard FedaPay).

Ensuite récupère la clé secrète **live** et remplace dans Vercel :
```
FEDAPAY_SECRET_KEY = ta clé secrète live
FEDAPAY_ENV        = live
```

## 4. Webhook (preuve de paiement)
1. Dashboard FedaPay → **Webhooks** → Nouveau webhook.
2. URL : `https://ton-domaine.vercel.app/api/fedapay-webhook`
3. Événements : `transaction.approved`, `transaction.canceled`, `transaction.declined`
4. Copie le secret du webhook et ajoute dans Vercel :
```
FEDAPAY_WEBHOOK_SECRET = le secret du webhook
```
5. Redéploie Vercel.

## 5. Récapitulatif
| Valeur | Où la mettre |
|---|---|
| Clé secrète FedaPay (sandbox/live) | Vercel Environment Variables uniquement |
| Secret webhook FedaPay | Vercel Environment Variables uniquement |
| URL de l’API (`/api/create-checkout-session`) | `config.js` (public, sans secret) |

Le navigateur ne voit jamais la clé secrète.
