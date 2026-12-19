# Créer / configurer KkiaPay (Bénin)

Cartelia utilise **KkiaPay** pour encaisser au Bénin (Mobile Money + cartes bancaires).

## 1. Créer le compte
1. Ouvre https://app.kkiapay.me/signup
2. Crée le compte (numéro ou e-mail), puis connecte-toi sur https://app.kkiapay.me

## 2. Récupérer les clés API
Dashboard KkiaPay → **Développeurs / API Keys** :
- Clé **publique**
- Clé **privée**
- Clé **secrète**

⚠️ Ne partage jamais la clé privée/secrète dans le chat. Mets-les uniquement dans Vercel (Environment Variables).

## 3. Variables Vercel (projet cartelia-dszm)
Ajoute dans Vercel → Settings → Environment Variables :
- `KKIAPAY_PUBLIC_KEY` = ta clé publique
- `KKIAPAY_PRIVATE_KEY` = ta clé privée
- `KKIAPAY_SECRET` = ta clé secrète (utilisée aussi pour vérifier le webhook)
- `KKIAPAY_SANDBOX` = `true` (test) puis `false` (live)
- `PUBLIC_SITE_URL` = `https://cartelia-dszm.vercel.app`

Puis redéploie.

## 4. Webhook (preuve de paiement)
Dashboard KkiaPay → **Développeurs / Webhooks** :
- URL : `https://cartelia-dszm.vercel.app/api/kkiapay-webhook`
- Secret : la même valeur que `KKIAPAY_SECRET`
- Événements : succès / échec de transaction

## 5. Test (sandbox)
- Mets `KKIAPAY_SANDBOX=true` et utilise les clés sandbox.
- Numéros de test (MTN Bénin succès) : `61000000` / `97000000` (voir doc KkiaPay sandbox).

## 6. Passage en réel
- Active ton compte (documents KYC : IFU/RCCM/pièce selon profil).
- Remplace par les clés live.
- Mets `KKIAPAY_SANDBOX=false`.
- Redéploie Vercel.
