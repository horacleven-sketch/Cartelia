/* ============================================================
   Cartelia — API serverless Stripe Checkout (Vercel / Netlify)

   Variables d’environnement à définir :
     STRIPE_SECRET_KEY = cle-de-test  (puis cle-live en production)
     PUBLIC_SITE_URL   = https://ton-domaine.vercel.app
   ============================================================ */

const Stripe = require("stripe");

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY manquante dans les variables d’environnement.");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const SITE_URL = (process.env.PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

module.exports = async function handler(req, res) {
  // Autorise l’app à appeler l’API même depuis un fichier local (file://).
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const mode = body.mode === "subscription" ? "subscription" : "payment";

    let line_items;

    if (mode === "subscription") {
      line_items = [
        {
          price_data: {
            currency: "eur",
            recurring: { interval: "year" },
            product_data: {
              name: "Cartelia — Abonnement entreprise",
              description: "Envois groupés illimités, logo, import CSV et facturation annuelle."
            },
            unit_amount: 59000
          },
          quantity: 1
        }
      ];
    } else {
      const items = Array.isArray(body.items) ? body.items : [];
      if (!items.length) return res.status(400).json({ error: "Le panier est vide." });

      line_items = items.map(item => ({
        price_data: {
          currency: "eur",
          product_data: {
            name:
              String(item.title || "Carte personnalisée").slice(0, 120) +
              (item.format === "print" ? " — imprimée" : " — digitale")
          },
          unit_amount: Math.max(1, Math.round(Number(item.price || 0) * 100))
        },
        quantity: Math.max(1, Math.min(99, Number(item.qty || 1)))
      }));
    }

    const session = await stripe.checkout.sessions.create({
      mode,
      line_items,
      success_url: `${SITE_URL}/?paid=1&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/?canceled=1`,
      customer_email: body.email || undefined,
      metadata: { source: "cartelia", mode }
    });

    return res.status(200).json({ id: session.id, url: session.url });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur Stripe." });
  }
};
