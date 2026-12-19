/* ============================================================
   Configuration Cartelia — FedaPay (Bénin / Afrique)

   Laisse checkoutEndpoint vide pour rester en mode démonstration.
   Une fois ton API déployée sur Vercel, colle son URL ici.
   ============================================================ */
window.CARTELIA_CONFIG = {
  // Paiement FedaPay (obligatoire pour encaisser)
  checkoutEndpoint: "",

  // Upload du visuel vers un stockage public (nécessaire pour Gelato)
  uploadEndpoint: "",

  // Création de la commande d’impression après paiement
  fulfillEndpoint: "",

  // Mobile Money direct (optionnel, si tu préfères le flux MTN/Orange/Wave maison)
  momoEndpoint: "",
  momoStatusEndpoint: "",
  momoCurrency: "XOF",

  // Devise affichée
  currency: "XOF",

  // URL de retour après paiement.
  siteUrl: ""
};
