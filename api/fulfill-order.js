/* ============================================================
   Cartelia - Finalisation après paiement : commande Gelato

   Accepte deux moyens de paiement :
   - card  : vérification de la transaction KkiaPay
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

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const method = body.paymentMethod === "momo" ? "momo" : "card";

    if (method === "card") {
      const publicKey = process.env.KKIAPAY_PUBLIC_KEY || process.env.NEXT_PUBLIC_KKIAPAY_KEY || "";
      const privateKey = process.env.KKIAPAY_PRIVATE_KEY || "";
      const secretKey = process.env.KKIAPAY_SECRET || "";
      if (!privateKey || !publicKey || !secretKey) {
        return res.status(503).json({ error: "KkiaPay non configuré (clés manquantes)." });
      }
      const txId = String(body.sessionId || body.transactionId || body.referenceId || "").trim();
      if (!txId) return res.status(400).json({ error: "Identifiant de transaction KkiaPay manquant." });
      const sandbox = String(process.env.KKIAPAY_SANDBOX || "true").toLowerCase() === "true";
      const base = sandbox ? "https://api-sandbox.kkiapay.me" : "https://api.kkiapay.me";
      const r = await fetch(`${base}/api/v1/transactions/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": publicKey,
          "x-private-key": privateKey,
          "x-secret-key": secretKey
        },
        body: JSON.stringify({ transactionId: txId })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) return res.status(502).json({ error: "Vérification KkiaPay impossible.", detail: data });
      if (String(data.status || "").toUpperCase() !== "SUCCESS") {
        return res.status(402).json({ error: "Paiement KkiaPay non confirmé.", status: data.status || null });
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
    if (!process.env.GELATO_API_KEY) {
      return res.status(503).json({ error: "Gelato non configuré (GELATO_API_KEY manquante)." });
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
