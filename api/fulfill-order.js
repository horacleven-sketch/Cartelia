/* ============================================================
   Cartelia — Finalisation après paiement : commande Gelato

   Accepte deux moyens de paiement :
   - card  : vérification de la transaction FedaPay
   - momo  : vérification du statut enregistré par le webhook MoMo

   Puis transmet les cartes imprimées à Gelato v4.
   ============================================================ */

const momo = require("../lib/momo-lib");

const GELATO_ENDPOINT = "https://order.gelatoapis.com/v4/orders";
const DEFAULT_CARD_UID = "cards_pf_5r_pt_100-lb-cover-coated-silk_cl_4-4_hor";

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });

  if (!process.env.GELATO_API_KEY) {
    return res.status(503).json({ error: "Gelato non configuré (GELATO_API_KEY manquante)." });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const method = body.paymentMethod === "momo" ? "momo" : "card";

    if (method === "card") {
      const secret = process.env.FEDAPAY_SECRET_KEY || "";
      if (!secret) return res.status(503).json({ error: "FedaPay non configuré." });
      const txId = String(body.sessionId || body.transactionId || body.referenceId || "").replace(/[^0-9]/g, "");
      if (!txId) return res.status(400).json({ error: "Identifiant de transaction FedaPay manquant." });
      const env = (process.env.FEDAPAY_ENV || "sandbox").toLowerCase();
      const base = env === "live" ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1";
      const r = await fetch(`${base}/transactions/${txId}`, { headers: { Authorization: `Bearer ${secret}` } });
      const data = await r.json().catch(() => ({}));
      const tx = data["v1/transaction"] || data.transaction || data;
      if (!r.ok) return res.status(502).json({ error: "Vérification FedaPay impossible." });
      if (String(tx.status || "").toLowerCase() !== "approved") {
        return res.status(402).json({ error: "Paiement FedaPay non confirmé." });
      }
    } else {
      const referenceId = String(body.referenceId || "");
      if (!referenceId) return res.status(400).json({ error: "Référence MoMo manquante." });
      const payment = await momo.getPayment(referenceId);
      if (!payment) return res.status(404).json({ error: "Paiement MoMo introuvable." });
      if (String(payment.status).toUpperCase() !== "SUCCESSFUL") {
        return res.status(402).json({ error: "Paiement Mobile Money non confirmé." });
      }
    }

    const printItems = (Array.isArray(body.items) ? body.items : []).filter(
      item => item && item.format === "print" && item.artworkUrl
    );
    if (!printItems.length) {
      return res.status(200).json({ skipped: true, reason: "Aucune carte imprimée à produire." });
    }

    const ship = body.shipping || {};
    const shippingAddress = {
      country: String(ship.country || "FR").toUpperCase().slice(0, 2),
      firstName: String(ship.firstName || "Client").slice(0, 80),
      lastName: String(ship.lastName || "").slice(0, 80),
      addressLine1: String(ship.addressLine1 || "").slice(0, 120),
      city: String(ship.city || "").slice(0, 80),
      postCode: String(ship.postCode || "").slice(0, 20),
      email: String(body.email || ship.email || "").slice(0, 120)
    };

    if (!shippingAddress.addressLine1 || !shippingAddress.city || !shippingAddress.postCode) {
      return res.status(400).json({ error: "Adresse de livraison incomplète." });
    }

    const reference = method === "momo" ? body.referenceId : body.sessionId;
    const payload = {
      orderType: "order",
      orderReferenceId: `cartelia-${String(reference).slice(-14)}`,
      customerReferenceId: String(body.email || "cartelia-client").slice(0, 100),
      currency: "eur",
      shippingAddress,
      items: printItems.map((item, index) => ({
        itemReferenceId: `carte-${index + 1}`,
        productUid: process.env.GELATO_PRODUCT_UID || DEFAULT_CARD_UID,
        quantity: Math.max(1, Math.min(50, Number(item.qty || 1))),
        files: [{ type: "default", url: String(item.artworkUrl) }]
      }))
    };

    const response = await fetch(GELATO_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": process.env.GELATO_API_KEY
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return res.status(502).json({ error: "Gelato a refusé la commande.", detail: JSON.stringify(data).slice(0, 500) });
    }

    return res.status(200).json({
      paymentMethod: method,
      gelatoOrderId: data.orderId || data.id || null,
      items: printItems.length
    });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur de finalisation." });
  }
};
