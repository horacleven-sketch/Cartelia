/* ============================================================
   Cartelia — Configuration paiement KkiaPay (Bénin / Afrique)

   Variables d’environnement à définir sur Vercel :
     KKIAPAY_PUBLIC_KEY  = clé publique KkiaPay (peut être dans config client aussi)
     KKIAPAY_PRIVATE_KEY = clé privée KkiaPay (serveur uniquement)
     KKIAPAY_SECRET      = secret webhook KkiaPay (serveur uniquement)
     KKIAPAY_SANDBOX     = true | false
   ============================================================ */

const KKIAPAY_PUBLIC_KEY = process.env.KKIAPAY_PUBLIC_KEY || "6b265ec410d8adc9cbe64a06";
const KKIAPAY_SANDBOX = String(process.env.KKIAPAY_SANDBOX || "true").toLowerCase() === "true";
const SITE_URL = (process.env.PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const PRICES_XOF = { digital: 2000, print: 3000, subscription: 350000 };

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return json(res, 405, { error: "Méthode non autorisée." });
  if (!KKIAPAY_PUBLIC_KEY) return json(res, 503, { error: "KkiaPay non configuré (KKIAPAY_PUBLIC_KEY manquante)." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const mode = body.mode === "subscription" ? "subscription" : "payment";

    let amount = 0;
    let reason = "Cartelia";

    if (mode === "subscription") {
      amount = PRICES_XOF.subscription;
      reason = "Cartelia — Abonnement entreprise (annuel)";
    } else {
      const items = Array.isArray(body.items) ? body.items : [];
      if (!items.length) return json(res, 400, { error: "Le panier est vide." });
      amount = items.reduce((sum, item) => {
        const fmt = item && item.format === "print" ? "print" : "digital";
        const qty = Math.max(1, Math.min(99, Number(item.qty || 1)));
        return sum + PRICES_XOF[fmt] * qty;
      }, 0);
      const names = items.map(i => String(i.title || "Carte").slice(0, 40)).slice(0, 3);
      reason = `Cartelia — ${names.join(", ")}`.slice(0, 120);
    }

    if (!Number.isFinite(amount) || amount < 1) return json(res, 400, { error: "Montant invalide." });

    const email = String(body.email || "").trim();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();

    return json(res, 200, {
      provider: "kkiapay",
      mode,
      amount: Math.round(amount),
      reason,
      sandbox: KKIAPAY_SANDBOX,
      key: KKIAPAY_PUBLIC_KEY,
      callback: `${SITE_URL}/?paid=1`,
      data: JSON.stringify({ source: "cartelia", mode, email: email || undefined }),
      name: name || undefined,
      email: email || undefined,
      phone: phone || undefined,
      countries: ["BJ"]
    });
  } catch (err) {
    return json(res, 500, { error: err && err.message ? err.message : "Erreur KkiaPay." });
  }
};
