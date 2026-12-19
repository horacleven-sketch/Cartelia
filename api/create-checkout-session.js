/* ============================================================
   Cartelia — API serverless FedaPay (Bénin / Afrique)

   Variables d’environnement à définir sur Vercel :
     FEDAPAY_SECRET_KEY = clé secrète FedaPay (sandbox ou live)
     FEDAPAY_ENV        = sandbox | live
     PUBLIC_SITE_URL    = https://ton-domaine.vercel.app
   ============================================================ */

const FEDAPAY_ENV = (process.env.FEDAPAY_ENV || "sandbox").toLowerCase();
const BASE = FEDAPAY_ENV === "live"
  ? "https://api.fedapay.com/v1"
  : "https://sandbox-api.fedapay.com/v1";
const SECRET = process.env.FEDAPAY_SECRET_KEY || "";
const SITE_URL = (process.env.PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const PRICES_XOF = { digital: 2000, print: 3000, subscription: 350000 };

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

async function fedapay(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${SECRET}`,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch (_) { data = { raw: text }; }
  if (!response.ok) {
    const msg = data.message || data.error || (data["v1/transaction"] && data["v1/transaction"].message) || text.slice(0, 300);
    const err = new Error(msg || `FedaPay ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return data;
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return json(res, 405, { error: "Méthode non autorisée." });
  if (!SECRET) return json(res, 503, { error: "FedaPay non configuré (FEDAPAY_SECRET_KEY manquante)." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const mode = body.mode === "subscription" ? "subscription" : "payment";

    let amount = 0;
    let description = "Cartelia";

    if (mode === "subscription") {
      amount = PRICES_XOF.subscription;
      description = "Cartelia — Abonnement entreprise (annuel)";
    } else {
      const items = Array.isArray(body.items) ? body.items : [];
      if (!items.length) return json(res, 400, { error: "Le panier est vide." });
      amount = items.reduce((sum, item) => {
        const fmt = item && item.format === "print" ? "print" : "digital";
        const qty = Math.max(1, Math.min(99, Number(item.qty || 1)));
        return sum + PRICES_XOF[fmt] * qty;
      }, 0);
      const names = items.map(i => String(i.title || "Carte").slice(0, 40)).slice(0, 3);
      description = `Cartelia — ${names.join(", ")}`.slice(0, 150);
    }

    if (!Number.isFinite(amount) || amount < 100) {
      return json(res, 400, { error: "Montant invalide." });
    }

    const customer = {};
    const email = String(body.email || "").trim();
    if (email) customer.email = email;

    const transactionPayload = {
      description,
      amount: Math.round(amount),
      currency: { iso: "XOF" },
      callback_url: `${SITE_URL}/?paid=1`,
      custom_metadata: { source: "cartelia", mode },
      ...(Object.keys(customer).length ? { customer } : {})
    };

    const created = await fedapay("/transactions", {
      method: "POST",
      body: JSON.stringify(transactionPayload)
    });

    const tx = created["v1/transaction"] || created.transaction || created;
    const id = tx.id;
    if (!id) return json(res, 502, { error: "Réponse FedaPay invalide (id manquant)." });

    // Ajoute l'id dans le callback pour le retour navigateur.
    try {
      await fedapay(`/transactions/${id}`, {
        method: "PUT",
        body: JSON.stringify({ callback_url: `${SITE_URL}/?paid=1&session_id=${encodeURIComponent(id)}` })
      });
    } catch (_) { /* non bloquant : le webhook reste la preuve serveur */ }

    const tokenRes = await fedapay(`/transactions/${id}/token`, { method: "POST", body: JSON.stringify({}) });
    const url = tokenRes.url || tokenRes.token_url || (tokenRes.token ? `https://process.fedapay.com/${tokenRes.token}` : null);
    if (!url) return json(res, 502, { error: "Lien de paiement FedaPay introuvable." });

    return json(res, 200, { id, url, provider: "fedapay" });
  } catch (err) {
    return json(res, err.status || 500, { error: err && err.message ? err.message : "Erreur FedaPay." });
  }
};
