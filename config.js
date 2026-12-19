/* Configuration Cartelia - mode reel (KkiaPay).
   La cle publique peut etre ici. Les cles privees restent sur Vercel. */
window.CARTELIA_CONFIG = {
  checkoutEndpoint: "https://cartelia-dszm.vercel.app/api/create-checkout-session",
  uploadEndpoint: "https://cartelia-dszm.vercel.app/api/upload-artwork",
  fulfillEndpoint: "https://cartelia-dszm.vercel.app/api/fulfill-order",
  momoEndpoint: "",
  momoStatusEndpoint: "",
  momoCurrency: "XOF",
  currency: "XOF",
  siteUrl: "https://cartelia-dszm.vercel.app",
  kkiapayKey: "6b265ec410d8adc9cbe64a06",
  kkiapaySandbox: true
};
