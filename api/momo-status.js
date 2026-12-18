/* Cartelia — Statut d’un paiement Mobile Money (MTN / Orange / Wave) */

const momo = require("../lib/momo-lib");

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Méthode non autorisée." });

  const query = req.query || {};
  const referenceId = String(query.referenceId || "");
  if (!referenceId) return res.status(400).json({ error: "referenceId manquant." });
  const provider = momo.supportedProviders().includes(query.provider) ? query.provider : "mtn";
  if (!momo.configured(provider)) {
    return res.status(503).json({ error: `Opérateur ${provider} non configuré côté serveur.` });
  }

  try {
    const local = await momo.getPayment(referenceId);
    if (!local) return res.status(404).json({ error: "Paiement introuvable." });

    const remote = await momo.momoStatus(provider, referenceId);
    const status = String(remote.status || "PENDING").toUpperCase();

    if (status !== local.status) {
      await momo.updatePayment(referenceId, {
        status,
        updated_at: new Date().toISOString(),
        financial_transaction_id: remote.financialTransactionId || null
      });
    }

    return res.status(200).json({
      status,
      amount: remote.amount || local.amount,
      currency: remote.currency || local.currency,
      reason: remote.reason || null
    });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur de vérification." });
  }
};
