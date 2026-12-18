/* Cartelia — Callback Mobile Money (POST ou PUT)
   Le callback est un signal : on confirme toujours avec l’API de l’opérateur. */

const momo = require("../lib/momo-lib");

module.exports = async function handler(req, res) {
  if (req.method === "OPTIONS") { res.setHeader("Access-Control-Allow-Methods", "POST, PUT, OPTIONS"); return res.status(204).end(); }
  if (!["POST", "PUT"].includes(req.method)) return res.status(405).end();

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const referenceId = String(
      (req.query && req.query.referenceId) ||
      body.referenceId ||
      (body.payer && body.payer.partyId) ||
      ""
    );
    const externalId = String(body.externalId || "");

    let payment = referenceId ? await momo.getPayment(referenceId) : null;
    if (!payment && externalId) payment = await momo.getPaymentByExternalId(externalId);
    if (!payment) return res.status(404).json({ error: "Paiement inconnu." });

    // On ne fait jamais confiance aveuglément au callback.
    const provider = payment.provider || "mtn";
    const remote = await momo.momoStatus(provider, payment.reference_id);
    const confirmed = momo.normaliseStatus(remote.status);

    await momo.updatePayment(payment.reference_id, {
      status: confirmed,
      updated_at: new Date().toISOString(),
      financial_transaction_id: remote.financialTransactionId || null
    });

    return res.status(200).json({ received: true, status: confirmed });
  } catch (err) {
    return res.status(500).json({ error: err && err.message ? err.message : "Erreur callback." });
  }
};
