/* ============================================================
   Configuration Cartelia — à remplir quand tu es prêt à encaisser.

   Laisse checkoutEndpoint vide pour rester en mode démonstration.
   Une fois ton API déployée, colle son URL ici, par exemple :
   "https://cartelia.vercel.app/api/create-checkout-session"
   ============================================================ */
window.CARTELIA_CONFIG = {
  // Stripe Checkout (obligatoire pour encaisser)
  checkoutEndpoint: "",

  // Upload du visuel vers un stockage public (nécessaire pour Gelato)
  uploadEndpoint: "",

  // Création de la commande d’impression après paiement
  fulfillEndpoint: "",

  // Mobile Money — option secondaire (MTN / Orange / Wave)
  momoEndpoint: "",
  momoStatusEndpoint: "",
  momoCurrency: "EUR",

  // Facultatif : utile plus tard si tu veux utiliser Stripe.js intégré.
  stripePublishableKey: "",

  // URL de retour après paiement (facultative si définie côté serveur).
  siteUrl: ""
};
