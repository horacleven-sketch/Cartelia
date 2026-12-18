/* Cartelia — Initier un paiement Mobile Money (MTN MoMo Collection) */

const momo = require("../lib/momo-lib");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const provider = momo.supportedProviders().includes(body.provider) ? body.provider : "mtn";
    if (!momo.configured(provider)) {
      return res.status(503).json({ error: `Opérateur ${provider} non configuré côté serveur.` });
    }

    const amount = Number(body.amount || 0);
    if (!amount || amount <= 0) return res.status(400).json({ error: "Montant invalide." });
    if (!body.phone) return res.status(400).json({ error: "Numéro Mobile Money manquant." });

    const externalId = `cartelia-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const callbackUrl = process.env.MOMO_CALLBACK_URL || "";

    const result = await momo.requestToPay({
      provider,
      amount,
      phone: body.phone,
      externalId,
      callbackUrl,
      currency: body.currency
    });
    const referenceId = result.referenceId;

    await momo.savePayment({
      provider,
      reference_id: referenceId,
      external_id: externalId,
      amount,
      currency: String(body.currency || momo.CURRENCY),
      phone: momo.normalisePhone(body.phone),
      status: "PENDING",
      email: String(body.email || "").slice(0, 120),
      items_json: JSON.stringify((body.items || []).map(i => ({
        title: i.title, format: i.format, qty: i.qty, artworkUrl: i.artworkUrl
      }))).slice(0, 4000),
      created_at: new Date().toISOString()
    });

    return res.status(200).json({
      referenceId,
      externalId,
      status: "PENDING",
      amount,
      checkoutUrl: result.checkoutUrl || null
    });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur MoMo." });
  }
};
