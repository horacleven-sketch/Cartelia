# Créer ton compte Stripe (étape 1 du mode réel)

Compte de test : **gratuit**, aucun vrai argent n’est débité. Compte live : versement sur ton compte bancaire, avec vérification d’identité.

---

## 1. Créer le compte

1. Ouvre https://dashboard.stripe.com/register
2. Renseigne : e-mail, nom, mot de passe
3. Vérifie ton e-mail via le lien reçu
4. Complète le profil :
   - pays,
   - type d’activité (« Vente en ligne » convient),
   - nom de l’entreprise ou nom personnel,
   - compte bancaire pour les versements,
   - informations fiscales.

⚠️ Stripe peut demander des justificatifs (pièce d’identité, site web, politique de remboursement). Prépare `privacy-policy.html`, déjà dans le projet.

---

## 2. Rester en mode test au début

En haut à droite du dashboard, assure-toi que le badge **« Mode test »** est affiché.

Les clés de test commencent par `cle-de-test`. Tant que tu utilises cette clé :
- les paiements sont fictifs,
- aucune somme n’est débitée,
- tu peux utiliser la carte `4242 4242 4242 4242`.

---

## 3. Récupérer la clé secrète

1. Dashboard Stripe → **Developers** → **API keys**
2. Dans la section **Standard keys**, clique sur **Reveal test key** pour `Secret key`
3. Copie la valeur `cle-de-test`

**Ne la colle pas dans le chat, ne la mets pas dans `config.js`, ne la commite pas sur GitHub.**

Elle sera ajoutée dans Vercel → **Settings → Environment Variables** :

```
STRIPE_SECRET_KEY = cle-de-test
PUBLIC_SITE_URL   = https://ton-domaine.vercel.app
```

---

## 4. Webhook (après le déploiement Vercel)

1. **Developers → Webhooks → Add endpoint**
2. URL : `https://ton-domaine.vercel.app/api/stripe-webhook`
3. Événements :
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
   - `charge.refunded`
4. Après création, clique sur l’endpoint → **Reveal signing secret** → `secret-de-signature`
5. Ajoute dans Vercel :

```
STRIPE_WEBHOOK_SECRET = secret-de-signature
```

6. Redéploie Vercel.

---

## 5. Passer en production plus tard

Quand tu veux de vrais encaissements :

1. Termine la vérification du compte Stripe.
2. Affiche la clé **live** (`cle-live`).
3. Remplace `STRIPE_SECRET_KEY` dans Vercel.
4. Crée un webhook avec la même URL et les mêmes événements, puis remplace `STRIPE_WEBHOOK_SECRET`.
5. Teste avec une vraie carte pour un montant minimal.

---

## Récapitulatif des valeurs à ne jamais exposer

| Valeur | Où la mettre |
|---|---|
| `cle-de-test` / `cle-live` | Vercel Environment Variables uniquement |
| `secret-de-signature` | Vercel Environment Variables uniquement |
| Clé publique `pk_...` | `config.js` uniquement si tu utilises Stripe.js (pas nécessaire ici) |

Le navigateur ne voit que l’URL de ton API, jamais la clé secrète.
